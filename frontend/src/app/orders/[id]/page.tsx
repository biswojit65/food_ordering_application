"use client";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Clock } from "lucide-react";
import { useOrder, useCancelOrder } from "@/hooks/useOrders";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatRelative, prettyStatus } from "@/lib/utils";
import { statusTone } from "@/components/orders/statusTone";
import type { OrderStatus } from "@/services/types";

const PIPELINE: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useOrder(id);
  const cancel = useCancelOrder();

  if (isPending) return <Skeleton className="container my-8 h-96" />;
  if (error || !data) return <p className="container py-8 text-destructive">Order not found.</p>;

  const currentIdx = PIPELINE.indexOf(data.status);
  const canCancel = data.status === "pending" || data.status === "confirmed";

  return (
    <div className="container py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Order #{data.id.slice(0, 8)}</h1>
          <p className="text-sm text-muted-foreground">
            Placed {formatRelative(data.createdAt)}
          </p>
        </div>
        <Badge variant={statusTone(data.status)} className="text-sm">
          {prettyStatus(data.status)}
        </Badge>
      </div>

      {/* Pipeline */}
      {data.status !== "cancelled" ? (
        <div className="rounded-xl border bg-card p-6">
          <div className="relative grid grid-cols-6 gap-2">
            {PIPELINE.map((s, i) => {
              const reached = i <= currentIdx;
              const active = i === currentIdx;
              return (
                <div key={s} className="flex flex-col items-center text-center">
                  <motion.div
                    initial={false}
                    animate={{ scale: active ? 1.1 : 1 }}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                      reached
                        ? "bg-primary border-primary text-primary-foreground"
                        : "bg-background border-border text-muted-foreground"
                    }`}
                  >
                    {reached ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                  </motion.div>
                  <span className="mt-2 text-[11px] md:text-xs text-muted-foreground capitalize">
                    {s.replace(/_/g, " ")}
                  </span>
                </div>
              );
            })}
          </div>
          {data.liveLocation && (
            <p className="mt-4 rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
              📍 Live location: {data.liveLocation.lat.toFixed(4)},{" "}
              {data.liveLocation.lng.toFixed(4)} · updated {formatRelative(data.liveLocation.at)}
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-destructive">
          This order was cancelled.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          <h2 className="font-semibold">Items</h2>
          <ul className="rounded-xl border bg-card divide-y">
            {data.items.map((i) => (
              <li key={i.id} className="flex items-center justify-between p-4 text-sm">
                <span>
                  {i.qty}× {i.name}
                </span>
                <span className="tabular-nums">{formatCurrency(i.priceCents * i.qty)}</span>
              </li>
            ))}
          </ul>

          {data.history.length > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <h2 className="font-semibold mb-3">History</h2>
              <ol className="space-y-1.5 text-sm">
                {data.history.map((h, idx) => (
                  <li key={idx} className="flex justify-between gap-2">
                    <span className="capitalize">{h.status.replace(/_/g, " ")}</span>
                    <span className="text-muted-foreground">{formatRelative(h.created_at)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <aside className="h-fit rounded-xl border bg-card p-5">
          <h3 className="font-semibold">Total</h3>
          <div className="mt-3 space-y-1 text-sm">
            <Row label="Subtotal" value={formatCurrency(data.subtotalCents)} />
            <Row label="Delivery" value={formatCurrency(data.deliveryCents)} />
            <Row label="Taxes" value={formatCurrency(data.taxCents)} />
            <div className="h-px bg-border my-2" />
            <Row label="Total" value={formatCurrency(data.totalCents)} bold />
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            Payment: <span className="capitalize">{data.paymentMethod}</span> · {data.paymentStatus}
          </div>
          <div className="mt-4 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
            {data.deliveryAddress.line1}, {data.deliveryAddress.city} ·{" "}
            {data.deliveryAddress.pincode}
          </div>
          {canCancel && (
            <Button
              variant="destructive"
              className="mt-4 w-full"
              onClick={() => cancel.mutate(data.id)}
              disabled={cancel.isPending}
            >
              {cancel.isPending ? "Cancelling…" : "Cancel order"}
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={bold ? "font-semibold text-lg" : ""}>{value}</span>
    </div>
  );
}
