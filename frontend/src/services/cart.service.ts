import { request } from "@/lib/apiClient";
import { ApiPath } from "@/constants";
import type { Cart } from "./types";

export const CartService = {
  get: () => request<Cart>("GET", ApiPath.cart.root),
  add: (itemId: string, qty: number) =>
    request<Cart>("POST", ApiPath.cart.items, { itemId, qty }),
  update: (itemId: string, qty: number) =>
    request<Cart>("PATCH", ApiPath.cart.item(itemId), { qty }),
  clear: () => request<Cart>("DELETE", ApiPath.cart.root),
};
