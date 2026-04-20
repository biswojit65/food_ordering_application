"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, Star } from "lucide-react";
import { memo } from "react";
import type { Restaurant } from "@/services/types";
import { Badge } from "@/components/ui/badge";

function RestaurantCardImpl({ r }: { r: Restaurant }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
    >
      <Link
        href={`/restaurants/${r.slug}`}
        className="group block overflow-hidden rounded-xl border bg-card shadow-sm hover:shadow-lg transition-shadow"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
          {r.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={r.coverImageUrl}
              alt={r.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 to-primary/5" />
          )}
          {r.vegOnly && (
            <Badge variant="success" className="absolute left-3 top-3">
              Pure Veg
            </Badge>
          )}
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold leading-tight line-clamp-1">{r.name}</h3>
            <div className="flex items-center gap-1 text-sm font-medium text-emerald-600">
              <Star className="h-3.5 w-3.5 fill-emerald-500 text-emerald-500" />
              {r.rating.toFixed(1)}
            </div>
          </div>
          <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
            {r.cuisines.slice(0, 3).join(" · ")}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {r.deliveryTimeMin} min
            </span>
            <span>{"₹".repeat(r.priceLevel)}</span>
            <span className="line-clamp-1">{r.city}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export const RestaurantCard = memo(RestaurantCardImpl);
