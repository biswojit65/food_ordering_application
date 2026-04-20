import { Router } from "express";
import { z } from "zod";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { validate } from "@/common/validate";
import { authenticate, requireRole } from "@/middleware/auth";
import { ForbiddenError, NotFoundError } from "@/common/errors";
import { query } from "@/infrastructure/db/pool";
import * as repo from "./menu.repository";
import * as restaurantSvc from "@/modules/restaurants/restaurant.service";

export const menuRouter = Router();

const CreateDto = z.object({
  restaurantId: z.string().uuid(),
  name: z.string().min(1).max(160),
  description: z.string().max(600).optional(),
  priceCents: z.number().int().min(1),
  category: z.string().min(1).max(60),
  isVeg: z.boolean().default(false),
  imageUrl: z.string().url().optional(),
});

const UpdateDto = z.object({
  name: z.string().min(1).max(160).optional(),
  description: z.string().max(600).optional(),
  priceCents: z.number().int().min(1).optional(),
  category: z.string().min(1).max(60).optional(),
  isVeg: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  imageUrl: z.string().url().optional(),
});

async function assertOwnsRestaurant(userId: string, role: string, restaurantId: string) {
  if (role === "admin") return;
  const r = await query<{ owner_id: string }>(
    "SELECT owner_id FROM restaurants WHERE id = $1",
    [restaurantId],
  );
  const owner = r.rows[0]?.owner_id;
  if (!owner || owner !== userId) throw new ForbiddenError("Not your restaurant");
}

menuRouter.get(
  "/restaurant/:restaurantId",
  asyncHandler(async (req, res) => {
    const items = await repo.listByRestaurant(req.params.restaurantId, false);
    return ok(
      res,
      items.map((m) => ({
        id: m.id,
        name: m.name,
        description: m.description,
        priceCents: m.price_cents,
        category: m.category,
        isVeg: m.is_veg,
        isAvailable: m.is_available,
        imageUrl: m.image_url,
      })),
    );
  }),
);

menuRouter.post(
  "/",
  authenticate,
  requireRole("restaurant_owner", "admin"),
  validate(CreateDto),
  asyncHandler(async (req, res) => {
    await assertOwnsRestaurant(req.user!.id, req.user!.role, req.body.restaurantId);
    const m = await repo.create(req.body);
    await restaurantSvc.invalidateRestaurant(m.restaurant_id);
    return ok(res, m, 201);
  }),
);

menuRouter.patch(
  "/:id",
  authenticate,
  requireRole("restaurant_owner", "admin"),
  validate(UpdateDto),
  asyncHandler(async (req, res) => {
    const existing = await repo.findById(req.params.id);
    if (!existing) throw new NotFoundError();
    await assertOwnsRestaurant(req.user!.id, req.user!.role, existing.restaurant_id);
    const m = await repo.update(req.params.id, req.body);
    if (!m) throw new NotFoundError();
    await restaurantSvc.invalidateRestaurant(m.restaurant_id);
    return ok(res, m);
  }),
);

menuRouter.delete(
  "/:id",
  authenticate,
  requireRole("restaurant_owner", "admin"),
  asyncHandler(async (req, res) => {
    const existing = await repo.findById(req.params.id);
    if (!existing) throw new NotFoundError();
    await assertOwnsRestaurant(req.user!.id, req.user!.role, existing.restaurant_id);
    await repo.remove(req.params.id);
    await restaurantSvc.invalidateRestaurant(existing.restaurant_id);
    return ok(res, { deleted: true });
  }),
);
