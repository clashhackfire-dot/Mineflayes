import { type BotStatus } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Clock, Heart, Drumstick, MapPin, Wifi, Gamepad2, Database } from "lucide-react";
import { useEffect, useState } from "react";

// Format seconds into HH:MM:SS
function formatUptime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function StatusPanel({ status }: { status?: BotStatus }) {
  const [localUptime, setLocalUptime] = useState(status?.uptime || 0);

  // Sync local uptime with server, but tick every second for smooth UI
  useEffect(() => {
    if (status?.uptime !== undefined) {
      setLocalUptime(status.uptime);
    }
  }, [status?.uptime]);

  useEffect(() => {
    if (!status?.connected) return;
    const interval = setInterval(() => {
      setLocalUptime(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [status?.connected]);

  if (!status || !status.connected) return null;

  // Helpers for render bars
  const renderBar = (value: number = 0, Icon: React.ElementType, fillClass: string, emptyClass: string) => {
    const max = 20; // 20 points = 10 icons
    const icons = [];
    for (let i = 0; i < 10; i++) {
      const iconValue = i * 2;
      let isFilled = false;
      let isHalf = false;
      
      if (value >= iconValue + 2) isFilled = true;
      else if (value >= iconValue + 1) isHalf = true;
      
      icons.push(
        <div key={i} className="relative">
          <Icon className={`w-4 h-4 ${emptyClass}`} />
          {(isFilled || isHalf) && (
            <div className={`absolute top-0 left-0 overflow-hidden ${isHalf ? 'w-[50%]' : 'w-full'}`}>
              <Icon className={`w-4 h-4 ${fillClass} fill-current`} />
            </div>
          )}
        </div>
      );
    }
    return <div className="flex gap-1">{icons}</div>;
  };

  return (
    <Card className="border-primary/20 bg-card/80 backdrop-blur-sm relative overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/50">
        <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary tracking-widest uppercase">
          <Activity className="w-4 h-4" />
          Telemetry Data
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 space-y-5">
        
        {/* Vitals */}
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>HULL INTEGRITY (HP)</span>
              <span>{status.health ?? 0}/20</span>
            </div>
            {renderBar(status.health, Heart, "text-destructive", "text-muted/30")}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>ENERGY RESERVES (FOOD)</span>
              <span>{status.food ?? 0}/20</span>
            </div>
            {renderBar(status.food, Drumstick, "text-orange-500", "text-muted/30")}
          </div>
        </div>

        {/* Spatial Data */}
        <div className="bg-background rounded-md p-3 border border-border">
          <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3 text-primary" />
            <span>SPATIAL COORDINATES</span>
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-center">
            <div className="bg-card p-1 rounded border border-border/50">
              <span className="text-[10px] text-muted-foreground block mb-1">X</span>
              <span className="text-sm">{status.position?.x != null ? status.position.x.toFixed(1) : "---"}</span>
            </div>
            <div className="bg-card p-1 rounded border border-border/50">
              <span className="text-[10px] text-muted-foreground block mb-1">Y</span>
              <span className="text-sm text-primary">{status.position?.y != null ? status.position.y.toFixed(1) : "---"}</span>
            </div>
            <div className="bg-card p-1 rounded border border-border/50">
              <span className="text-[10px] text-muted-foreground block mb-1">Z</span>
              <span className="text-sm">{status.position?.z != null ? status.position.z.toFixed(1) : "---"}</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex flex-col gap-1 border border-border p-2 rounded-sm">
            <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3"/> UPTIME</span>
            <span className="font-mono text-sm">{formatUptime(localUptime)}</span>
          </div>
          <div className="flex flex-col gap-1 border border-border p-2 rounded-sm">
            <span className="text-muted-foreground flex items-center gap-1"><Wifi className="w-3 h-3"/> PING</span>
            <span className="font-mono text-sm">{status.ping ?? 0}ms</span>
          </div>
          <div className="flex flex-col gap-1 border border-border p-2 rounded-sm">
            <span className="text-muted-foreground flex items-center gap-1"><Gamepad2 className="w-3 h-3"/> MODE</span>
            <span className="font-mono text-sm uppercase">{status.gameMode || "unknown"}</span>
          </div>
          <div className="flex flex-col gap-1 border border-border p-2 rounded-sm">
            <span className="text-muted-foreground flex items-center gap-1"><Database className="w-3 h-3"/> VERSION</span>
            <span className="font-mono text-sm">{status.version || "unknown"}</span>
          </div>
        </div>
        
      </CardContent>
    </Card>
  );
}
