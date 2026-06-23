import { Router } from "express";
import { createBot, destroyBot, getBotStatus, getLogs, sendChat, getSavedConfig } from "../lib/bot";
import { ConnectBotBody, SendChatBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router = Router();

router.get("/bot/status", (_req, res) => {
  const status = getBotStatus();
  res.json(status);
});

router.post("/bot/connect", (req, res) => {
  const parse = ConnectBotBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid request body", details: parse.error.issues });
    return;
  }

  const { host, port, username, version } = parse.data;

  createBot({
    host,
    port: port ?? 25565,
    username,
    version: version ?? undefined,
    autoReconnect: true,
  });

  logger.info({ host, port, username }, "Bot connect requested");
  res.json(getBotStatus());
});

router.post("/bot/disconnect", (_req, res) => {
  destroyBot();
  res.json(getBotStatus());
});

router.post("/bot/chat", (req, res) => {
  const parse = SendChatBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { message } = parse.data;
  const status = getBotStatus();

  if (!status.connected) {
    res.status(400).json({ error: "Bot is not connected" });
    return;
  }

  const sent = sendChat(message);
  res.json({ sent, message });
});

router.get("/bot/logs", (_req, res) => {
  res.json(getLogs());
});

router.get("/bot/config", (_req, res) => {
  res.json(getSavedConfig());
});

export default router;
