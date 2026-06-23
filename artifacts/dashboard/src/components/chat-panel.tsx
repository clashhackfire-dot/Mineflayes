import { useEffect, useRef, useState } from "react";
import { useGetBotLogs, useSendChat, getGetBotLogsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, TerminalSquare } from "lucide-react";

export function ChatPanel({ connected }: { connected: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [chatInput, setChatInput] = useState("");
  
  const { data: logs = [] } = useGetBotLogs({
    query: { 
      refetchInterval: 2000, 
      queryKey: ["/api/bot/logs"],
      enabled: connected
    }
  });

  const sendMutation = useSendChat();

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current;
      scrollElement.scrollTop = scrollElement.scrollHeight;
    }
  }, [logs]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !connected) return;
    
    sendMutation.mutate({ data: { message: chatInput } }, {
      onSuccess: () => {
        setChatInput("");
        queryClient.invalidateQueries({ queryKey: getGetBotLogsQueryKey() });
      }
    });
  };

  const getLogStyle = (type: string) => {
    switch(type) {
      case "chat": return "text-primary border-l-2 border-primary pl-2";
      case "system": return "text-muted-foreground italic border-l-2 border-muted-foreground/30 pl-2";
      case "error": return "text-destructive font-bold bg-destructive/10 border-l-2 border-destructive pl-2";
      case "event": return "text-blue-400 border-l-2 border-blue-400/50 pl-2";
      default: return "text-foreground border-l-2 border-border pl-2";
    }
  };

  return (
    <div className="flex flex-col h-full bg-background relative z-0">
      {/* Decorative background logo */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5">
        <TerminalSquare className="w-64 h-64 text-primary" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-1 font-mono text-sm z-10" ref={scrollRef}>
        {!connected && (
          <div className="flex items-center justify-center h-full text-muted-foreground text-xs uppercase tracking-widest animate-pulse">
            <span className="bg-card px-4 py-2 border border-border rounded">NO ACTIVE CONNECTION</span>
          </div>
        )}
        
        {connected && logs.length === 0 && (
          <div className="text-muted-foreground text-xs italic">Awaiting signals...</div>
        )}

        {logs.map((log) => (
          <div key={log.id} className={`py-1 ${getLogStyle(log.type)} hover:bg-card/50 transition-colors`}>
            <span className="text-[10px] text-muted-foreground/50 mr-3">
              {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
            </span>
            {log.username && (
              <span className="font-bold mr-2 opacity-80">&lt;{log.username}&gt;</span>
            )}
            <span className="break-words whitespace-pre-wrap">{log.message}</span>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-primary/20 bg-card z-10 relative">
        <form onSubmit={handleSend} className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-primary font-bold">&gt;</span>
            <Input 
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={connected ? "Enter command or message..." : "Link severed."}
              disabled={!connected || sendMutation.isPending}
              className="pl-8 bg-background border-primary/30 text-primary font-mono focus-visible:ring-primary h-10"
            />
          </div>
          <Button 
            type="submit" 
            disabled={!connected || !chatInput.trim() || sendMutation.isPending}
            className="w-12 h-10 p-0 bg-primary/20 text-primary hover:bg-primary/30 border border-primary/50"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
