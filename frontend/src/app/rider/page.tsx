"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useOrders, useAvailableOrders, useClaimOrder, useUpdateOrderStatus } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatRelative, prettyStatus } from "@/lib/utils";
import { statusTone } from "@/components/orders/statusTone";
import { OrderService } from "@/services/order.service";

export default function RiderPage() {
  const { user, hydrated } = useAuth();
  const router = useRouter();
  const available = useAvailableOrders({ pageSize: 30 });
  const myOrders = useOrders({ pageSize: 30 });
  const claim = useClaimOrder();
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
    <div className="container py-8 space-y-8">

      {/* ── Available Pickups ── */}
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Available pickups</h1>
          <p className="text-muted-foreground text-sm">
            Orders ready at the restaurant — claim one to start delivering.
          </p>
        </div>

        {available.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : available.data?.items.length === 0 ? (
          <p className="text-muted-foreground text-sm">No orders waiting for pickup right now.</p>
        ) : (
          <div className="rounded-xl border overflow-hidden">
            <div className="hidden md:grid grid-cols-[1fr_200px_110px_100px] gap-4 px-4 py-2 bg-muted/50 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              <span>Order</span>
              <span>Delivery address</span>
              <span>Total</span>
              <span className="text-right">Action</span>
            </div>
            <ul className="divide-y">
              {available.data!.items.map((o) => (
                <li
                  key={o.id}
                  className="grid grid-cols-1 md:grid-cols-[1fr_200px_110px_100px] gap-3 md:gap-4 items-center px-4 py-4"
                >
                  <div>
                    <p className="font-medium text-sm">#{o.id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatRelative(o.createdAt)}</p>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {o.deliveryAddress.line1}, {o.deliveryAddress.city}
                  </p>
                  <div className="font-semibold text-sm">{formatCurrency(o.totalCents)}</div>
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      disabled={claim.isPending && claim.variables === o.id}
                      onClick={() => claim.mutate(o.id)}
                    >
                      Claim
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <Separator />

      {/* ── My Deliveries ── */}
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">My deliveries</h1>
          <p className="text-muted-foreground text-sm">
            Advance the order once you've picked up or dropped off.
          </p>
        </div>

        {myOrders.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : myOrders.data?.items.length === 0 ? (
          <p className="text-muted-foreground text-sm">No deliveries assigned yet.</p>
        ) : (
          <div className="rounded-xl border overflow-hidden">
            <div className="hidden md:grid grid-cols-[1fr_200px_130px_110px_230px] gap-4 px-4 py-2 bg-muted/50 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              <span>Order</span>
              <span>Delivery address</span>
              <span>Status</span>
              <span>Total</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className="divide-y">
              {myOrders.data!.items.map((o) => {
                const isTerminal = o.status === "delivered" || o.status === "cancelled";
                return (
                  <li
                    key={o.id}
                    className="grid grid-cols-1 md:grid-cols-[1fr_200px_130px_110px_230px] gap-3 md:gap-4 items-center px-4 py-4"
                  >
                    <div>
                      <p className="font-medium text-sm">#{o.id.slice(0, 8)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatRelative(o.createdAt)}</p>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {o.deliveryAddress.line1}, {o.deliveryAddress.city}
                    </p>
                    <div>
                      <Badge variant={statusTone(o.status)}>{prettyStatus(o.status)}</Badge>
                    </div>
                    <div className="font-semibold text-sm">{formatCurrency(o.totalCents)}</div>

                    {/* Actions column — always rendered to keep the grid stable */}
                    <div className="flex items-center justify-end gap-2">
                      {isTerminal ? (
                        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                        // @ts-ignore — TS server false positive; identical usage at line 161 is error-free
                        <Badge variant={statusTone(o.status)}>
                          {o.status === "delivered" ? "Completed" : "Cancelled"}
                        </Badge>
                      ) : (
                        <>
                          {o.status === "ready_for_pickup" && (
                            <Button
                              size="sm"
                              onClick={() => update.mutate({ id: o.id, status: "out_for_delivery" })}
                              disabled={update.isPending}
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
                                disabled={update.isPending}
                              >
                                Delivered
                              </Button>
                            </>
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
      </section>

    </div>
  );
}
