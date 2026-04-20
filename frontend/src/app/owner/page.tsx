"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useOrders, useUpdateOrderStatus } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { statusTone } from "@/components/orders/statusTone";
import { formatCurrency, formatRelative, prettyStatus } from "@/lib/utils";
import type { OrderStatus } from "@/services/types";

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready_for_pickup",
};

export default function OwnerPage() {
  const { user, hydrated } = useAuth();
  const router = useRouter();
  const orders = useOrders({ pageSize: 30 });
  const update = useUpdateOrderStatus();

  if (!hydrated) return null;
  if (user?.role !== "restaurant_owner") {
    router.replace("/");
    return null;
  }

  return (
    <div className="container py-8 space-y-4">
      <h1 className="text-2xl font-bold">Kitchen dashboard</h1>
      <p className="text-muted-foreground">
        Orders across your restaurants. Live updates arrive via WebSocket.
      </p>

      {orders.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : orders.data?.items.length === 0 ? (
        <p className="text-muted-foreground">No orders yet.</p>
      ) : (
        <ul className="space-y-3">
          {orders.data!.items.map((o) => {
            const next = NEXT[o.status];
            return (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
              >
                <div>
                  <p className="font-medium">#{o.id.slice(0, 8)}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.items.length} items · {formatRelative(o.createdAt)}
                  </p>
                </div>
                <Badge variant={statusTone(o.status)}>{prettyStatus(o.status)}</Badge>
                <span className="font-semibold">{formatCurrency(o.totalCents)}</span>
                <div className="flex gap-2">
                  {next && (
                    <Button
                      size="sm"
                      onClick={() => update.mutate({ id: o.id, status: next })}
                      disabled={update.isPending}
                    >
                      Advance to {prettyStatus(next)}
                    </Button>
                  )}
                  {o.status === "pending" || o.status === "confirmed" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => update.mutate({ id: o.id, status: "cancelled" })}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
