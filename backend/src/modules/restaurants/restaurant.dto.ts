import { z } from "zod";

export const ListRestaurantsQuery = z.object({
  q: z.string().max(100).optional(),
  cuisine: z.string().max(60).optional(),
  vegOnly: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((v) => (v === "true" ? true : v === "false" ? false : undefined)),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z.enum(["rating", "deliveryTime", "priceAsc", "priceDesc"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListRestaurantsInput = z.infer<typeof ListRestaurantsQuery>;

export const CreateRestaurantDto = z.object({
  name: z.string().min(2).max(140),
  description: z.string().max(600).optional(),
  cuisines: z.array(z.string()).min(1).max(10),
  addressLine: z.string().min(5).max(240),
  city: z.string().min(2).max(80),
  priceLevel: z.number().int().min(1).max(4).default(2),
  vegOnly: z.boolean().default(false),
  deliveryTimeMin: z.number().int().min(5).max(180).default(30),
  coverImageUrl: z.string().url().optional(),
});
