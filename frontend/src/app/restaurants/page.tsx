"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RestaurantCard } from "@/components/restaurants/RestaurantCard";
import { useCuisines, useRestaurants } from "@/hooks/useRestaurants";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { RestaurantFilters } from "@/services/restaurant.service";

export default function RestaurantsPage() {
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 300);
  const [cuisine, setCuisine] = useState<string | undefined>();
  const [vegOnly, setVegOnly] = useState(false);
  const [sort, setSort] = useState<RestaurantFilters["sort"]>("rating");
  const [page, setPage] = useState(1);

  // Reset page when any filter changes
  useEffect(() => setPage(1), [debounced, cuisine, vegOnly, sort]);

  const filters: RestaurantFilters = useMemo(
    () => ({ q: debounced || undefined, cuisine, vegOnly: vegOnly || undefined, sort, page, pageSize: 12 }),
    [debounced, cuisine, vegOnly, sort, page],
  );

  const { data, isPending, isFetching, error } = useRestaurants(filters);
  const { data: cuisines } = useCuisines();

  return (
    <div className="container py-8">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Restaurants</h1>
          <p className="text-muted-foreground">
            {data?.total ? `${data.total} places` : "Discover what's cooking"} near you.
          </p>
        </div>

        <div className="sticky top-16 z-10 -mx-2 flex flex-col gap-3 rounded-xl border bg-background/85 p-3 backdrop-blur md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search restaurants, cuisines…"
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
              />
              Veg only
            </label>
            <select
              className="h-10 rounded-md border bg-background px-3 text-sm"
              value={sort ?? ""}
              onChange={(e) => setSort(e.target.value as RestaurantFilters["sort"])}
            >
              <option value="rating">Top rated</option>
              <option value="deliveryTime">Fastest delivery</option>
              <option value="priceAsc">Price: low to high</option>
              <option value="priceDesc">Price: high to low</option>
            </select>
            <Button variant="ghost" size="sm" aria-hidden>
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {cuisines && cuisines.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <CuisineChip label="All" active={!cuisine} onClick={() => setCuisine(undefined)} />
            {cuisines.map((c) => (
              <CuisineChip
                key={c}
                label={c}
                active={cuisine === c}
                onClick={() => setCuisine(cuisine === c ? undefined : c)}
              />
            ))}
          </div>
        )}

        {error ? (
          <p className="text-destructive">Something went wrong. Please retry.</p>
        ) : isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full" />
            ))}
          </div>
        ) : data?.items.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div
              className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? "opacity-70" : ""}`}
            >
              {data!.items.map((r) => (
                <RestaurantCard key={r.id} r={r} />
              ))}
            </div>

            {data!.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {data!.page} / {data!.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data!.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function CuisineChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="transition-transform hover:scale-[1.03] active:scale-95">
      <Badge variant={active ? "default" : "outline"}>{label}</Badge>
    </button>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
      <div className="text-4xl">🍽️</div>
      <h3 className="text-lg font-semibold">No restaurants match your filters</h3>
      <p className="text-sm text-muted-foreground">Try a broader search or clear a filter.</p>
    </div>
  );
}
