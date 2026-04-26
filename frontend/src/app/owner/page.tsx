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

const CANCELLABLE = new Set<OrderStatus>(["pending", "confirmed"]);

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
    <div className="container py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Kitchen dashboard</h1>
        <p className="text-muted-foreground text-sm">
          Orders across your restaurants. Live updates arrive via WebSocket.
        </p>
      </div>

      {orders.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : orders.data?.items.length === 0 ? (
        <p className="text-muted-foreground">No orders yet.</p>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          {/* Header row */}
          <div className="hidden md:grid grid-cols-[1fr_140px_110px_260px] gap-4 px-4 py-2 bg-muted/50 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            <span>Order</span>
            <span>Status</span>
            <span>Total</span>
            <span className="text-right">Actions</span>
          </div>

          <ul className="divide-y">
            {orders.data!.items.map((o) => {
              const next = NEXT[o.status];
              const canCancel = CANCELLABLE.has(o.status);
              const isTerminal = o.status === "delivered" || o.status === "cancelled";

              return (
                <li
                  key={o.id}
                  className="grid grid-cols-1 md:grid-cols-[1fr_140px_110px_260px] gap-3 md:gap-4 items-center px-4 py-4"
                >
                  {/* Order ID + meta */}
                  <div>
                    <p className="font-medium text-sm">#{o.id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatRelative(o.createdAt)}
                    </p>
                  </div>

                  {/* Status badge — fixed width column */}
                  <div>
                    <Badge variant={statusTone(o.status)}>{prettyStatus(o.status)}</Badge>
                  </div>

                  {/* Amount — fixed width column */}
                  <div className="font-semibold text-sm">
                    {formatCurrency(o.totalCents)}
                  </div>

                  {/* Actions — fixed width, right-aligned; empty placeholder keeps grid stable */}
                  <div className="flex items-center justify-end gap-2">
                    {isTerminal ? (
                      <span className="text-xs text-muted-foreground italic">
                        {o.status === "delivered" ? "Completed" : "Cancelled"}
                      </span>
                    ) : (
                      <>
                        {next && (
                          <Button
                            size="sm"
                            onClick={() => update.mutate({ id: o.id, status: next })}
                            disabled={update.isPending}
                          >
                            Advance to {prettyStatus(next)}
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => update.mutate({ id: o.id, status: "cancelled" })}
                            disabled={update.isPending}
                          >
                            Cancel
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
