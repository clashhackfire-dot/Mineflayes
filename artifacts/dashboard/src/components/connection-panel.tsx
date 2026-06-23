import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useConnectBot, 
  useDisconnectBot, 
  useGetBotConfig, 
  getGetBotStatusQueryKey,
  getGetBotLogsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plug, PowerOff } from "lucide-react";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  host: z.string().min(1, "Server IP is required"),
  port: z.coerce.number().min(1).max(65535).default(25565),
  username: z.string().min(1, "Username is required"),
  version: z.string().optional().default(""),
  autoReconnect: z.boolean().default(true),
});

export function ConnectionPanel({ connected }: { connected: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: config } = useGetBotConfig({
    query: { queryKey: ["/api/bot/config"] }
  });

  const connectMutation = useConnectBot();
  const disconnectMutation = useDisconnectBot();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      host: "",
      port: 25565,
      username: "MCBot",
      version: "",
      autoReconnect: true,
    },
  });

  // Pre-fill form from config
  useEffect(() => {
    if (config && !connected) {
      form.reset({
        host: config.host || "",
        port: config.port || 25565,
        username: config.username || "MCBot",
        version: config.version || "",
        autoReconnect: config.autoReconnect ?? true,
      });
    }
  }, [config, connected, form]);

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    connectMutation.mutate({
      data: {
        host: values.host,
        port: values.port,
        username: values.username,
        version: values.version || undefined,
        // @ts-ignore
        autoReconnect: values.autoReconnect
      }
    }, {
      onSuccess: () => {
        toast({ title: "Connecting", description: `Initializing connection to ${values.host}...` });
        queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBotLogsQueryKey() });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Connection Failed", description: String(err) });
      }
    });
  };

  const handleDisconnect = () => {
    disconnectMutation.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "Disconnected", description: "Bot has been disconnected." });
        queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBotLogsQueryKey() });
      }
    });
  };

  return (
    <Card className="border-primary/20 shadow-[0_0_10px_rgba(0,255,0,0.05)] bg-card/80 backdrop-blur-sm relative overflow-hidden">
      {/* Decorative scanline */}
      <div className="absolute top-0 left-0 w-full h-1 bg-primary/30"></div>
      
      <CardHeader className="pb-4">
        <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary tracking-widest uppercase">
          <Plug className="w-4 h-4" />
          Uplink Configuration
        </CardTitle>
      </CardHeader>
      <CardContent>
        {connected ? (
          <div className="space-y-4">
            <div className="bg-primary/10 border border-primary/20 p-4 rounded-md text-sm">
              <p className="text-primary font-bold mb-2">CONNECTION ESTABLISHED</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="text-muted-foreground">HOST:</span>
                <span className="text-foreground">{form.getValues("host")}:{form.getValues("port")}</span>
                <span className="text-muted-foreground">IDENTITY:</span>
                <span className="text-foreground">{form.getValues("username")}</span>
              </div>
            </div>
            <Button 
              variant="destructive" 
              className="w-full font-bold tracking-widest text-xs h-10"
              onClick={handleDisconnect}
              disabled={disconnectMutation.isPending}
            >
              {disconnectMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PowerOff className="w-4 h-4 mr-2" />}
              SEVER CONNECTION
            </Button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-4 gap-4">
                <div className="col-span-3">
                  <FormField
                    control={form.control}
                    name="host"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs text-muted-foreground">TARGET HOST</FormLabel>
                        <FormControl>
                          <Input placeholder="mc.example.com" className="bg-background font-mono text-sm h-8" {...field} />
                        </FormControl>
                        <FormMessage className="text-[10px]" />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="col-span-1">
                  <FormField
                    control={form.control}
                    name="port"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs text-muted-foreground">PORT</FormLabel>
                        <FormControl>
                          <Input type="number" className="bg-background font-mono text-sm h-8" {...field} />
                        </FormControl>
                        <FormMessage className="text-[10px]" />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">IDENTITY (USERNAME)</FormLabel>
                    <FormControl>
                      <Input placeholder="BotName" className="bg-background font-mono text-sm h-8" {...field} />
                    </FormControl>
                    <FormMessage className="text-[10px]" />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4 items-end">
                <FormField
                  control={form.control}
                  name="version"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-muted-foreground">PROTOCOL VER.</FormLabel>
                      <FormControl>
                        <Input placeholder="auto" className="bg-background font-mono text-sm h-8" {...field} />
                      </FormControl>
                      <FormMessage className="text-[10px]" />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="autoReconnect"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-md border border-border bg-background p-2 h-8 space-y-0">
                      <FormLabel className="text-xs text-muted-foreground cursor-pointer">AUTO-RECONNECT</FormLabel>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="data-[state=checked]:bg-primary"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold tracking-widest text-xs h-10 mt-2"
                disabled={connectMutation.isPending}
              >
                {connectMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    INITIALIZING...
                  </>
                ) : (
                  <>
                    <Plug className="w-4 h-4 mr-2" />
                    INITIALIZE UPLINK
                  </>
                )}
              </Button>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}
