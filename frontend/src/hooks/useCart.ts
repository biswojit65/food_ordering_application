"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CartService } from "@/services/cart.service";
import type { Cart } from "@/services/types";
import { useAuth } from "./useAuth";
import { ApiError } from "@/lib/apiClient";
import { QueryKey } from "@/constants";

export function useCart() {
  const { isAuthenticated, user } = useAuth();
  return useQuery({
    queryKey: QueryKey.cart(),
    queryFn: () => CartService.get(),
    enabled: isAuthenticated && user?.role === "customer",
    staleTime: 10 * 1000,
  });
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, qty }: { itemId: string; qty: number }) =>
      CartService.add(itemId, qty),
    onMutate: async ({ itemId, qty }) => {
      await qc.cancelQueries({ queryKey: QueryKey.cart() });
      const prev = qc.getQueryData<Cart>(QueryKey.cart());
      if (prev) {
        const next = structuredClone(prev) as Cart;
        const existing = next.items.find((i) => i.id === itemId);
        if (existing) {
          existing.qty += qty;
        } else {
          // Stub the new line so the cart count updates immediately.
          next.items.push({
            id: itemId,
            name: "",
            priceCents: 0,
            qty,
            lineTotalCents: 0,
            imageUrl: null,
            isAvailable: true,
          });
        }
        qc.setQueryData<Cart>(QueryKey.cart(), next);
      }
      return { prev };
    },
    // Replace the stale optimistic entry with the authoritative server response —
    // no separate invalidate/refetch, so there is no intermediate flash.
    onSuccess: (data) => {
      qc.setQueryData<Cart>(QueryKey.cart(), data);
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(QueryKey.cart(), ctx.prev);
      toast.error((err as ApiError).message ?? "Could not add to cart");
    },
  });
}

export function useUpdateCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, qty }: { itemId: string; qty: number }) =>
      CartService.update(itemId, qty),
    onSuccess: (data) => qc.setQueryData(QueryKey.cart(), data),
    onError: (e: ApiError) => toast.error(e.message),
  });
}

export function useClearCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => CartService.clear(),
    onSuccess: (data) => qc.setQueryData(QueryKey.cart(), data),
  });
}
