"use client";
import { useNotifications, useMarkAllRead, useMarkRead } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelative } from "@/lib/utils";

export default function NotificationsPage() {
  const { data, isPending } = useNotifications();
  const markAll = useMarkAllRead();
  const markOne = useMarkRead();

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <Button variant="outline" size="sm" onClick={() => markAll.mutate()}>
          Mark all read
        </Button>
      </div>
      {isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : data?.items.length === 0 ? (
        <p className="text-muted-foreground">No notifications yet.</p>
      ) : (
        <ul className="space-y-2">
          {data!.items.map((n) => (
            <li
              key={n.id}
              className={`rounded-xl border p-4 transition-colors ${
                n.read_at ? "bg-card" : "bg-primary/5 border-primary/30"
              }`}
              onClick={() => !n.read_at && markOne.mutate(n.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{n.title}</p>
                  <p className="text-sm text-muted-foreground">{n.body}</p>
                </div>
                <span className="whitespace-nowrap text-xs text-muted-foreground">
                  {formatRelative(n.created_at)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
