"use client";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { request } from "@/lib/apiClient";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatRelative, prettyStatus } from "@/lib/utils";
import { statusTone } from "@/components/orders/statusTone";

interface Metrics {
  totals: {
    users: number;
    restaurants: number;
    activeOrders: number;
    ordersToday: number;
    revenueTodayCents: number;
  };
  queues: Record<string, Record<string, number>>;
  redis: { memory: string };
  timestamp: string;
}

interface RecentOrderRow {
  id: string;
  status: string;
  total_cents: number;
  payment_status: string;
  created_at: string;
  customer_email: string;
  restaurant_name: string;
}

export default function AdminPage() {
  const { user, hydrated } = useAuth();
  const router = useRouter();

  const metrics = useQuery({
    queryKey: ["admin", "metrics"],
    queryFn: () => request<Metrics>("GET", "/admin/metrics"),
    refetchInterval: 5_000,
    enabled: user?.role === "admin",
  });
  const orders = useQuery({
    queryKey: ["admin", "recent"],
    queryFn: () => request<RecentOrderRow[]>("GET", "/admin/orders/recent"),
    refetchInterval: 10_000,
    enabled: user?.role === "admin",
  });

  if (!hydrated) return null;
  if (user?.role !== "admin") {
    router.replace("/");
    return null;
  }

  return (
    <div className="container py-8 space-y-6">
      <h1 className="text-2xl font-bold">Operations dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.isPending ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24" />)
        ) : metrics.data ? (
          <>
            <KPI label="Users" value={String(metrics.data.totals.users)} />
            <KPI label="Restaurants" value={String(metrics.data.totals.restaurants)} />
            <KPI label="Active orders" value={String(metrics.data.totals.activeOrders)} />
            <KPI label="Today's orders" value={String(metrics.data.totals.ordersToday)} />
            <KPI
              label="Revenue today"
              value={formatCurrency(metrics.data.totals.revenueTodayCents)}
            />
          </>
        ) : null}
      </div>

      {metrics.data && (
        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(metrics.data.queues).map(([name, counts]) => (
            <Card key={name}>
              <CardHeader>
                <CardTitle className="capitalize">{name} queue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  {Object.entries(counts).map(([k, v]) => (
                    <div key={k} className="rounded-md border p-2">
                      <div className="font-semibold">{v}</div>
                      <div className="text-muted-foreground capitalize">{k}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.isPending ? (
            <Skeleton className="h-40 w-full" />
          ) : orders.data?.length === 0 ? (
            <p className="text-muted-foreground">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">ID</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Restaurant</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4 text-right">Total</th>
                    <th className="py-2 pr-4">When</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.data!.map((o) => (
                    <tr key={o.id} className="border-t">
                      <td className="py-2 pr-4">
                        <Link href={`/orders/${o.id}`} className="text-primary">
                          {o.id.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="py-2 pr-4">{o.customer_email}</td>
                      <td className="py-2 pr-4">{o.restaurant_name}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={statusTone(o.status as never)}>
                          {prettyStatus(o.status)}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 capitalize">{o.payment_status}</td>
                      <td className="py-2 pr-4 text-right">{formatCurrency(o.total_cents)}</td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {formatRelative(o.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function KPI({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="py-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}
