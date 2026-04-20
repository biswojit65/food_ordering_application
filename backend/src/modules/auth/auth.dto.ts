import { z } from "zod";

export const RegisterDto = z.object({
  email: z.string().email().max(255).toLowerCase(),
  password: z
    .string()
    .min(8, "min 8 chars")
    .max(72)
    .regex(/[A-Z]/, "needs an uppercase")
    .regex(/[a-z]/, "needs a lowercase")
    .regex(/[0-9]/, "needs a digit"),
  name: z.string().min(1).max(120),
  role: z.enum(["customer", "restaurant_owner", "delivery_partner"]).default("customer"),
  phone: z.string().min(7).max(20).optional(),
});
export type RegisterInput = z.infer<typeof RegisterDto>;

export const LoginDto = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1).max(72),
  totp: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
});
export type LoginInput = z.infer<typeof LoginDto>;

export const RefreshDto = z.object({
  refreshToken: z.string().min(10),
});

export const TotpEnableDto = z.object({
  token: z.string().regex(/^\d{6}$/),
});
