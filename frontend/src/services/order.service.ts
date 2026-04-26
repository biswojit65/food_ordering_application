import { request } from "@/lib/apiClient";
import { ApiPath } from "@/constants";
import type { Order, OrderDetail, OrderStatus, Paginated } from "./types";

export interface CreateOrderInput {
  deliveryAddress: {
    line1: string;
    city: string;
    pincode: string;
    instructions?: string;
  };
  paymentMethod: "card" | "upi" | "cod" | "wallet";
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

export const OrderService = {
  create: (body: CreateOrderInput, idempotencyKey: string) =>
    request<Order>("POST", ApiPath.orders.root, body, { idempotencyKey }),

  list: (opts: { status?: OrderStatus; page?: number; pageSize?: number } = {}) =>
    request<Paginated<Order>>(
      "GET",
      `${ApiPath.orders.root}${qs(opts as Record<string, unknown>)}`,
    ),

  listAvailable: (opts: { page?: number; pageSize?: number } = {}) =>
    request<Paginated<Order>>(
      "GET",
      `${ApiPath.orders.available}${qs(opts as Record<string, unknown>)}`,
    ),

  get: (id: string) => request<OrderDetail>("GET", ApiPath.orders.one(id)),

  updateStatus: (id: string, status: OrderStatus) =>
    request<Order>("PATCH", ApiPath.orders.status(id), { status }),

  cancel: (id: string) => request<Order>("POST", ApiPath.orders.cancel(id)),

  claim: (id: string) =>
    request<{ claimed: boolean; orderId: string }>("POST", ApiPath.orders.claim(id)),

  updateLocation: (id: string, lat: number, lng: number) =>
    request<{ lat: number; lng: number; at: string }>("POST", ApiPath.orders.location(id), {
      lat,
      lng,
    }),
};
