import mineflayer, { type Bot } from "mineflayer";
import { logger } from "./logger";

export interface BotConfig {
  host: string;
  port: number;
  username: string;
  version?: string;
  autoReconnect: boolean;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  type: "chat" | "system" | "error" | "event";
  message: string;
  username?: string;
}

interface BotState {
  connected: boolean;
  host: string | null;
  port: number | null;
  username: string | null;
  health: number | null;
  food: number | null;
  position: { x: number | null; y: number | null; z: number | null };
  ping: number | null;
  uptime: number | null;
  reconnectCount: number;
  gameMode: string | null;
  version: string | null;
  connectedAt: number | null;
}

const MAX_LOGS = 200;
const RECONNECT_DELAY_MS = 5000;

let bot: Bot | null = null;
let config: BotConfig | null = null;
let state: BotState = {
  connected: false,
  host: null,
  port: null,
  username: null,
  health: null,
  food: null,
  position: { x: null, y: null, z: null },
  ping: null,
  uptime: null,
  reconnectCount: 0,
  gameMode: null,
  version: null,
  connectedAt: null,
};
let logs: LogEntry[] = [];
let logIdCounter = 1;
let reconnectTimer: NodeJS.Timeout | null = null;

function addLog(type: LogEntry["type"], message: string, username?: string) {
  const entry: LogEntry = {
    id: logIdCounter++,
    timestamp: new Date().toISOString(),
    type,
    message,
    username,
  };
  logs.push(entry);
  if (logs.length > MAX_LOGS) {
    logs = logs.slice(logs.length - MAX_LOGS);
  }
  logger.info({ logType: type, message, username }, "Bot log entry");
}

function resetState() {
  state = {
    ...state,
    connected: false,
    health: null,
    food: null,
    position: { x: null, y: null, z: null },
    ping: null,
    uptime: null,
    gameMode: null,
    version: null,
    connectedAt: null,
  };
}

function scheduleReconnect() {
  if (!config?.autoReconnect) return;
  if (reconnectTimer) return;

  addLog("system", `Auto-reconnecting in ${RECONNECT_DELAY_MS / 1000}s...`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (config && !state.connected) {
      state.reconnectCount++;
      addLog("system", `Reconnect attempt #${state.reconnectCount}`);
      createBot(config);
    }
  }, RECONNECT_DELAY_MS);
}

export function createBot(cfg: BotConfig): void {
  config = cfg;

  if (bot) {
    try {
      bot.removeAllListeners();
      bot.end();
    } catch (_) {}
    bot = null;
  }

  resetState();
  state.host = cfg.host;
  state.port = cfg.port;
  state.username = cfg.username;
  state.version = cfg.version || null;

  addLog("system", `Connecting to ${cfg.host}:${cfg.port} as ${cfg.username}...`);

  try {
    const botOptions: mineflayer.BotOptions = {
      host: cfg.host,
      port: cfg.port,
      username: cfg.username,
      auth: "offline",
      hideErrors: false,
    };

    if (cfg.version) {
      botOptions.version = cfg.version;
    }

    bot = mineflayer.createBot(botOptions);
  } catch (err) {
    addLog("error", `Failed to create bot: ${err}`);
    scheduleReconnect();
    return;
  }

  bot.on("login", () => {
    state.connected = true;
    state.connectedAt = Date.now();
    state.version = bot?.version || null;
    state.gameMode = bot?.game?.gameMode?.toString() || null;
    addLog("event", `Logged in to ${cfg.host}:${cfg.port} as ${cfg.username}`);
    logger.info({ host: cfg.host, port: cfg.port, username: cfg.username }, "Bot logged in");
  });

  bot.on("spawn", () => {
    addLog("event", "Bot spawned in world");
    try {
      const pos = bot?.entity?.position;
      if (pos) {
        state.position = {
          x: Math.round(pos.x * 10) / 10,
          y: Math.round(pos.y * 10) / 10,
          z: Math.round(pos.z * 10) / 10,
        };
      }
    } catch (_) {}
  });

  bot.on("chat", (username: string, message: string) => {
    addLog("chat", message, username);
  });

  bot.on("message", (jsonMsg: { toString: () => string }) => {
    try {
      const text = jsonMsg.toString();
      if (text && text.trim()) {
        const isServerMsg = !text.includes(">") || text.startsWith("[Server]") || text.startsWith("[INFO]");
        if (isServerMsg) {
          addLog("system", text);
        }
      }
    } catch (_) {}
  });

  bot.on("health", () => {
    if (!bot) return;
    state.health = bot.health ?? null;
    state.food = bot.food ?? null;
  });

  bot.on("move", () => {
    if (!bot?.entity?.position) return;
    const pos = bot.entity.position;
    state.position = {
      x: Math.round(pos.x * 10) / 10,
      y: Math.round(pos.y * 10) / 10,
      z: Math.round(pos.z * 10) / 10,
    };
  });

  setInterval(() => {
    if (!bot || !state.connected) return;
    try {
      state.ping = (bot as unknown as { _client?: { latency?: number } })._client?.latency ?? null;
    } catch (_) {}
  }, 5000);

  bot.on("kicked", (reason: string) => {
    const msg = typeof reason === "string" ? reason : JSON.stringify(reason);
    addLog("error", `Kicked from server: ${msg}`);
    resetState();
    bot = null;
    scheduleReconnect();
  });

  bot.on("error", (err: Error) => {
    addLog("error", `Connection error: ${err.message}`);
    logger.error({ err }, "Bot error");
  });

  bot.on("end", (reason: string) => {
    if (state.connected) {
      addLog("event", `Disconnected: ${reason || "connection ended"}`);
    }
    resetState();
    bot = null;
    scheduleReconnect();
  });
}

export function destroyBot(): void {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (bot) {
    try {
      bot.removeAllListeners();
      bot.end();
    } catch (_) {}
    bot = null;
  }
  config = config ? { ...config, autoReconnect: false } : null;
  resetState();
  addLog("system", "Bot disconnected by user");
}

export function sendChat(message: string): boolean {
  if (!bot || !state.connected) return false;
  try {
    bot.chat(message);
    addLog("chat", message, state.username || "BOT");
    return true;
  } catch (err) {
    addLog("error", `Failed to send chat: ${err}`);
    return false;
  }
}

export function getBotStatus(): BotState & { uptime: number | null } {
  const uptime = state.connectedAt ? Math.floor((Date.now() - state.connectedAt) / 1000) : null;
  return { ...state, uptime };
}

export function getLogs(): LogEntry[] {
  return [...logs];
}

export function getSavedConfig(): Omit<BotConfig, "autoReconnect"> & { autoReconnect: boolean } {
  return {
    host: config?.host ?? null,
    port: config?.port ?? null,
    username: config?.username ?? null,
    version: config?.version ?? null,
    autoReconnect: config?.autoReconnect ?? true,
  } as unknown as BotConfig;
}
