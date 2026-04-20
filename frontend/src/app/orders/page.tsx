"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useOrders } from "@/hooks/useOrders";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency, formatRelative, prettyStatus } from "@/lib/utils";
import { statusTone } from "@/components/orders/statusTone";

export default function OrdersPage() {
  const { hydrated, isAuthenticated } = useAuth();
  const router = useRouter();
  const orders = useOrders({ pageSize: 30 });

  if (!hydrated) return <Skeleton className="container my-8 h-96" />;
  if (!isAuthenticated) {
    router.replace("/login?next=/orders");
    return null;
  }

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-6">Your orders</h1>

      {orders.isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : orders.data?.items.length === 0 ? (
        <p className="text-muted-foreground">No orders yet.</p>
      ) : (
        <ul className="space-y-3">
          {orders.data!.items.map((o) => (
            <li key={o.id}>
              <Link
                href={`/orders/${o.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 hover:shadow-sm transition-shadow"
              >
                <div>
                  <p className="font-medium">Order #{o.id.slice(0, 8)}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.items.length} items · {formatRelative(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={statusTone(o.status)}>{prettyStatus(o.status)}</Badge>
                  <span className="font-semibold">{formatCurrency(o.totalCents)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
