"use client";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCart, useClearCart, useUpdateCartItem } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { useRouter } from "next/navigation";

export default function CartPage() {
  const { isAuthenticated, hydrated, user } = useAuth();
  const router = useRouter();
  const cart = useCart();
  const update = useUpdateCartItem();
  const clear = useClearCart();

  if (!hydrated) return <PageSkeleton />;
  if (!isAuthenticated) {
    return (
      <div className="container py-16 text-center">
        <h1 className="text-2xl font-semibold">Sign in to view your cart</h1>
        <p className="text-muted-foreground">Your items are saved, we promise.</p>
        <Button className="mt-4" onClick={() => router.push("/login?next=/cart")}>
          Log in
        </Button>
      </div>
    );
  }
  if (user?.role !== "customer") {
    return (
      <div className="container py-16 text-center">
        <h1 className="text-2xl font-semibold">Carts are for customers</h1>
      </div>
    );
  }
  if (cart.isPending) return <PageSkeleton />;

  const data = cart.data;
  if (!data || data.items.length === 0) {
    return (
      <div className="container py-16 flex flex-col items-center gap-3 text-center">
        <ShoppingBag className="h-10 w-10 text-muted-foreground" />
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <p className="text-muted-foreground">Explore restaurants to find something tasty.</p>
        <Button asChild>
          <Link href="/restaurants">Browse restaurants</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8 grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Your cart</h1>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => clear.mutate()}
            disabled={clear.isPending}
          >
            <Trash2 className="h-4 w-4" /> Clear
          </Button>
        </div>

        <ul className="space-y-2">
          {data.items.map((i) => (
            <li
              key={i.id}
              className="flex items-center justify-between gap-3 rounded-lg border bg-card p-3"
            >
              <div className="min-w-0">
                <p className="font-medium truncate">{i.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(i.priceCents)} each
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Decrease"
                  onClick={() => update.mutate({ itemId: i.id, qty: i.qty - 1 })}
                  disabled={update.isPending}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="min-w-6 text-center tabular-nums font-medium">{i.qty}</span>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Increase"
                  onClick={() => update.mutate({ itemId: i.id, qty: i.qty + 1 })}
                  disabled={update.isPending}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="w-20 text-right font-semibold">{formatCurrency(i.lineTotalCents)}</p>
            </li>
          ))}
        </ul>
      </div>

      <aside className="h-fit rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <Row label="Subtotal" value={formatCurrency(data.subtotalCents)} />
          <Row
            label="Delivery"
            value={data.deliveryCents === 0 ? "Free" : formatCurrency(data.deliveryCents)}
          />
          <Row label="Taxes" value={formatCurrency(data.taxCents)} />
          <div className="my-2 h-px bg-border" />
          <Row label="Total" value={formatCurrency(data.totalCents)} bold />
        </dl>
        <Button className="mt-6 w-full" size="lg" asChild>
          <Link href="/checkout">Proceed to checkout</Link>
        </Button>
      </aside>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={bold ? "font-semibold text-lg" : ""}>{value}</dd>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="container py-8 grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
