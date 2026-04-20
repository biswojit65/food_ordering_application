import { request } from "@/lib/apiClient";
import { ApiPath } from "@/constants";
import type { Paginated, Restaurant, RestaurantDetail } from "./types";

export interface RestaurantFilters {
  q?: string;
  cuisine?: string;
  vegOnly?: boolean;
  minRating?: number;
  sort?: "rating" | "deliveryTime" | "priceAsc" | "priceDesc";
  page?: number;
  pageSize?: number;
}

function qs(obj: Record<string, unknown>) {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const RestaurantService = {
  list: (filters: RestaurantFilters = {}) =>
    request<Paginated<Restaurant>>(
      "GET",
      `${ApiPath.restaurants.list}${qs(filters as Record<string, unknown>)}`,
    ),

  detail: (slugOrId: string) =>
    request<RestaurantDetail>("GET", ApiPath.restaurants.detail(slugOrId)),

  cuisines: () => request<string[]>("GET", ApiPath.restaurants.cuisines),
};
