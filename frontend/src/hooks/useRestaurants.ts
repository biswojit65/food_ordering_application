"use client";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { RestaurantService, RestaurantFilters } from "@/services/restaurant.service";
import { QueryKey } from "@/constants";

export function useRestaurants(filters: RestaurantFilters) {
  return useQuery({
    queryKey: QueryKey.restaurants.list(filters as Record<string, unknown>),
    queryFn: () => RestaurantService.list(filters),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export function useCuisines() {
  return useQuery({
    queryKey: QueryKey.restaurants.cuisines(),
    queryFn: () => RestaurantService.cuisines(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useRestaurant(slugOrId: string | undefined) {
  return useQuery({
    queryKey: QueryKey.restaurants.detail(slugOrId),
    queryFn: () => RestaurantService.detail(slugOrId!),
    enabled: !!slugOrId,
    staleTime: 60 * 1000,
  });
}
