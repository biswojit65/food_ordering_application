"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useOrders, useUpdateOrderStatus } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatRelative, prettyStatus } from "@/lib/utils";
import { statusTone } from "@/components/orders/statusTone";
import { OrderService } from "@/services/order.service";

export default function RiderPage() {
  const { user, hydrated } = useAuth();
  const router = useRouter();
  const orders = useOrders({ pageSize: 30 });
  const update = useUpdateOrderStatus();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!hydrated) return null;
  if (user?.role !== "delivery_partner") {
    router.replace("/");
    return null;
  }

  const pushLocation = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await new Promise<void>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Geolocation not available"));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              await OrderService.updateLocation(orderId, pos.coords.latitude, pos.coords.longitude);
              toast.success("Location shared");
              resolve();
            } catch (e) {
              reject(e);
            }
          },
          (err) => reject(err),
          { enableHighAccuracy: true, timeout: 10_000 },
        );
      });
    } catch (e) {
      toast.error((e as Error).message || "Couldn't share location");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container py-8 space-y-4">
      <h1 className="text-2xl font-bold">Your deliveries</h1>
      <p className="text-muted-foreground">
        Advance the order once you've picked up or dropped off.
      </p>

      {orders.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : orders.data?.items.length === 0 ? (
        <p className="text-muted-foreground">No deliveries assigned.</p>
      ) : (
        <ul className="space-y-3">
          {orders.data!.items.map((o) => (
            <li
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
            >
              <div>
                <p className="font-medium">#{o.id.slice(0, 8)}</p>
                <p className="text-xs text-muted-foreground">
                  {o.deliveryAddress.line1}, {o.deliveryAddress.city}
                </p>
                <p className="text-xs text-muted-foreground">{formatRelative(o.createdAt)}</p>
              </div>
              <Badge variant={statusTone(o.status)}>{prettyStatus(o.status)}</Badge>
              <span className="font-semibold">{formatCurrency(o.totalCents)}</span>
              <div className="flex gap-2">
                {o.status === "ready_for_pickup" && (
                  <Button
                    size="sm"
                    onClick={() => update.mutate({ id: o.id, status: "out_for_delivery" })}
                  >
                    Start delivery
                  </Button>
                )}
                {o.status === "out_for_delivery" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => pushLocation(o.id)}
                      disabled={busyId === o.id}
                    >
                      Share location
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => update.mutate({ id: o.id, status: "delivered" })}
                    >
                      Delivered
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
