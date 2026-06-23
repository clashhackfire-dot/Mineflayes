import { useState, useEffect } from "react";
import { useGetBotStatus, useGetBotLogs, useDisconnectBot } from "@workspace/api-client-react";
import { ConnectionPanel } from "@/components/connection-panel";
import { StatusPanel } from "@/components/status-panel";
import { ChatPanel } from "@/components/chat-panel";
import { Bot, Terminal, ShieldAlert, Cpu } from "lucide-react";

export default function Dashboard() {
  // Poll every 2 seconds
  const { data: botStatus } = useGetBotStatus({
    query: { refetchInterval: 2000, queryKey: ["/api/bot/status"] }
  });

  const isConnected = botStatus?.connected ?? false;

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-border/50 pb-4">
        <Bot className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">MCBot Dashboard</h1>
          <p className="text-xs text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <Terminal className="w-3 h-3" />
            Terminal Uplink Established
          </p>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs border border-border bg-card px-3 py-1 rounded-sm">
            <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-primary animate-pulse" : "bg-destructive"}`}></span>
            <span className={isConnected ? "text-primary" : "text-destructive"}>
              {isConnected ? "SYSTEM ONLINE" : "OFFLINE"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        {/* Left Column: Connection & Status */}
        <div className="flex flex-col gap-6 lg:col-span-1">
          <ConnectionPanel connected={isConnected} />
          {isConnected && (
            <StatusPanel status={botStatus} />
          )}
          
          {!isConnected && (
            <div className="flex-1 flex flex-col items-center justify-center border border-border/30 border-dashed rounded-md bg-card/20 text-muted-foreground p-8 text-center space-y-4">
              <ShieldAlert className="w-12 h-12 text-muted-foreground/50" />
              <div>
                <p className="text-sm font-bold">SYSTEM STANDBY</p>
                <p className="text-xs mt-1">Awaiting connection parameters...</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Chat/Logs */}
        <div className="lg:col-span-2 flex flex-col min-h-[500px]">
          <div className="border border-primary/20 bg-card rounded-md flex flex-col flex-1 shadow-[0_0_15px_rgba(0,255,0,0.05)] overflow-hidden">
            <div className="border-b border-primary/20 bg-primary/5 px-4 py-2 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-primary tracking-widest">COMMUNICATIONS LINK</span>
            </div>
            <ChatPanel connected={isConnected} />
          </div>
        </div>
      </div>
    </div>
  );
}
