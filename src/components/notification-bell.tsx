import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, MessageCircle, Inbox } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { compatibleSupabase } from "@/integrations/supabase/client-compat";
import { cn } from "@/lib/utils";

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  link_url: string | null;
  channel: string;
  delivery_status: string;
  recipient_phone: string | null;
  is_read: boolean;
  created_at: string;
}

export function NotificationBell({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: items = [] } = useQuery({
    queryKey: ["my-notifications", userId],
    enabled: Boolean(userId),
    retry: false,
    staleTime: 30 * 1000,
    queryFn: async () => {
      const { data, error } = await compatibleSupabase
        .from("notifications")
        .select("id,title,body,link_url,channel,delivery_status,recipient_phone,is_read,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(15);
      // Gracefully return empty if scripts/notifications_setup.sql hasn't been applied yet.
      if (error) return [] as NotificationRow[];
      return (data ?? []) as NotificationRow[];
    },
  });

  // Subscribe to Realtime inserts for instant bell badge updates
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notif-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ["my-notifications", userId] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, qc]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const markRead = async (n: NotificationRow) => {
    if (!n.is_read) {
      await compatibleSupabase.from("notifications").update({ is_read: true }).eq("id", n.id);
      void qc.invalidateQueries({ queryKey: ["my-notifications", userId] });
    }
    setOpen(false);
    if (n.link_url) {
      navigate({ to: n.link_url as never });
    }
  };

  const markAllRead = async () => {
    if (unreadCount === 0) return;
    await compatibleSupabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    void qc.invalidateQueries({ queryKey: ["my-notifications", userId] });
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-primary-foreground hover:bg-white/10 cursor-pointer md:h-7 md:w-7"
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-action px-1 text-[10px] font-bold leading-none text-action-foreground tabular-nums">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(92vw,360px)] p-0">
        <div className="flex items-center justify-between px-3 py-2.5">
          <DropdownMenuLabel className="p-0 font-display text-sm font-bold text-primary">
            Notifications
          </DropdownMenuLabel>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 min-h-0 px-2 text-[12px] text-link"
              onClick={() => void markAllRead()}
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator className="my-0" />

        {items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Inbox className="mx-auto h-7 w-7 text-muted-text" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-ink">No notifications yet</p>
            <p className="mt-0.5 text-[12px] text-muted-text">
              New leads, quotes, enquiries, and order updates will appear here.
            </p>
          </div>
        ) : (
          <ul className="max-h-[360px] divide-y divide-border overflow-y-auto">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => void markRead(n)}
                  className={cn(
                    "w-full px-3.5 py-3 text-left transition-colors hover:bg-page cursor-pointer",
                    !n.is_read && "bg-primary/5",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className={cn("text-sm leading-snug", !n.is_read ? "font-semibold text-primary" : "font-medium text-ink")}>
                      {n.title}
                    </p>
                    {!n.is_read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-[2px] bg-action" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] text-muted-text line-clamp-2">{n.body}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-text">
                    <span>{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</span>
                    {n.channel === "whatsapp" && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 font-medium",
                          n.delivery_status === "sent"
                            ? "border-success/25 bg-success-bg text-success"
                            : n.delivery_status === "failed"
                              ? "border-danger/25 bg-danger-bg text-danger"
                              : "border-border bg-page text-muted-text",
                        )}
                      >
                        <MessageCircle className="h-3 w-3" aria-hidden="true" />
                        {n.delivery_status === "sent"
                          ? "WhatsApp sent"
                          : n.delivery_status === "pending"
                            ? "WhatsApp queued"
                            : "WhatsApp failed"}
                      </span>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
