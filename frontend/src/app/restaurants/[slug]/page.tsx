"use client";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Clock, Loader2, Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useRestaurant } from "@/hooks/useRestaurants";
import { useAddToCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/utils";
import type { MenuItem } from "@/services/types";

export default function RestaurantDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data, isPending, error } = useRestaurant(slug);
  const { isAuthenticated, user } = useAuth();
  const addToCart = useAddToCart();

  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categorized = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    (data?.menu ?? []).forEach((m) => {
      if (!map.has(m.category)) map.set(m.category, []);
      map.get(m.category)!.push(m);
    });
    return map;
  }, [data]);

  const categories = useMemo(() => Array.from(categorized.keys()), [categorized]);

  const add = (itemId: string) => {
    if (!isAuthenticated || user?.role !== "customer") {
      router.push("/login?next=/restaurants/" + slug);
      return;
    }
    addToCart.mutate({ itemId, qty: 1 });
  };

  if (isPending) {
    return (
      <div className="container py-8 space-y-6">
        <Skeleton className="h-60 w-full rounded-xl" />
        <Skeleton className="h-8 w-1/3" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }
  if (error || !data) return <p className="container py-8 text-destructive">Restaurant not found.</p>;

  return (
    <div>
      <div className="relative h-64 md:h-80 w-full overflow-hidden border-b bg-muted">
        {data.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.coverImageUrl} alt={data.name} className="h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      <div className="container -mt-20 relative z-10">
        <div className="rounded-xl border bg-card p-6 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{data.name}</h1>
                {data.vegOnly && <Badge variant="success">Pure Veg</Badge>}
              </div>
              <p className="mt-1 text-muted-foreground">{data.description}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {data.cuisines.join(" · ")} · {data.addressLine}, {data.city}
              </p>
            </div>
            <div className="flex gap-3">
              <Stat
                icon={<Star className="h-4 w-4 fill-emerald-500 text-emerald-500" />}
                value={data.rating.toFixed(1)}
                label={`${data.ratingCount} reviews`}
              />
              <Stat
                icon={<Clock className="h-4 w-4 text-primary" />}
                value={`${data.deliveryTimeMin}m`}
                label="delivery"
              />
            </div>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            <CategoryChip
              label="All"
              active={!activeCategory}
              onClick={() => setActiveCategory(null)}
            />
            {categories.map((c) => (
              <CategoryChip
                key={c}
                label={c}
                active={activeCategory === c}
                onClick={() => setActiveCategory(c === activeCategory ? null : c)}
              />
            ))}
          </div>
        )}

        <div className="my-6 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-8">
            {Array.from(categorized.entries())
              .filter(([c]) => !activeCategory || c === activeCategory)
              .map(([cat, items]) => (
                <div key={cat}>
                  <h2 className="text-xl font-semibold mb-3">{cat}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {items.map((m) => (
                      <MenuItemCard
                        key={m.id}
                        item={m}
                        onAdd={() => add(m.id)}
                        adding={addToCart.isPending && addToCart.variables?.itemId === m.id}
                      />
                    ))}
                  </div>
                </div>
              ))}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-xl border p-5 bg-card">
              <h3 className="font-semibold">How it works</h3>
              <ol className="mt-3 space-y-2 text-sm text-muted-foreground list-decimal list-inside">
                <li>Add items to your cart</li>
                <li>Checkout with your saved address</li>
                <li>Track your order in real time</li>
              </ol>
              <Button className="mt-5 w-full" asChild>
                <a href="/cart">Go to cart</a>
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-lg border px-3 py-2 text-center min-w-[90px]">
      <div className="flex items-center justify-center gap-1 text-sm font-semibold">
        {icon}
        {value}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function CategoryChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick}>
      <Badge variant={active ? "default" : "outline"}>{label}</Badge>
    </button>
  );
}

function MenuItemCard({
  item,
  onAdd,
  adding,
}: {
  item: MenuItem;
  onAdd: () => void;
  adding: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-4 hover:shadow-sm transition">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className={`inline-flex h-3 w-3 border-2 items-center justify-center ${
              item.isVeg ? "border-emerald-600" : "border-red-600"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                item.isVeg ? "bg-emerald-600" : "bg-red-600"
              }`}
            />
          </span>
          <h3 className="font-medium line-clamp-1">{item.name}</h3>
        </div>
        {item.description && (
          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{item.description}</p>
        )}
        <p className="mt-2 font-semibold">{formatCurrency(item.priceCents)}</p>
      </div>
      <Button size="sm" onClick={onAdd} disabled={!item.isAvailable || adding}>
        {adding
          ? <Loader2 className="h-4 w-4 animate-spin" />
          : <Plus className="h-4 w-4" />}
        {item.isAvailable ? (adding ? "Adding…" : "Add") : "Sold out"}
      </Button>
    </div>
  );
}
