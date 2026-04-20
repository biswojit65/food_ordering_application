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
        if (existing) existing.qty += qty;
        qc.setQueryData<Cart>(QueryKey.cart(), next);
      }
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(QueryKey.cart(), ctx.prev);
      toast.error((err as ApiError).message ?? "Could not add to cart");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: QueryKey.cart() }),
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
