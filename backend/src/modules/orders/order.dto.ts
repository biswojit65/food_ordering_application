import { z } from "zod";

export const CreateOrderDto = z.object({
  deliveryAddress: z.object({
    line1: z.string().min(4).max(240),
    city: z.string().min(2).max(80),
    pincode: z.string().min(3).max(12),
    instructions: z.string().max(240).optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
  }),
  paymentMethod: z.enum(["card", "upi", "cod", "wallet"]).default("card"),
});
export type CreateOrderInput = z.infer<typeof CreateOrderDto>;

export const OrderStatus = z.enum([
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
  "cancelled",
]);
export type OrderStatusType = z.infer<typeof OrderStatus>;

export const UpdateStatusDto = z.object({ status: OrderStatus });

export const LocationUpdateDto = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const ListOrdersQuery = z.object({
  status: OrderStatus.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
