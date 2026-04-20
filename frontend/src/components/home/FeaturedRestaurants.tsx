"use client";
import { useRestaurants } from "@/hooks/useRestaurants";
import { RestaurantCard } from "@/components/restaurants/RestaurantCard";
import { Skeleton } from "@/components/ui/skeleton";

export function FeaturedRestaurants() {
  const { data, isPending, error } = useRestaurants({ sort: "rating", pageSize: 6 });
  if (isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-72 w-full" />
        ))}
      </div>
    );
  }
  if (error) {
    return <p className="text-destructive">Couldn’t load restaurants. Please try again.</p>;
  }
  if (!data?.items.length) return <p className="text-muted-foreground">No restaurants yet.</p>;

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {data.items.map((r) => (
        <RestaurantCard key={r.id} r={r} />
      ))}
    </div>
  );
}
