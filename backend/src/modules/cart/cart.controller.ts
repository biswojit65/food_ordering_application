import { Router } from "express";
import { z } from "zod";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { validate } from "@/common/validate";
import { authenticate, requireRole } from "@/middleware/auth";
import * as svc from "./cart.service";

export const cartRouter = Router();

const AddDto = z.object({
  itemId: z.string().uuid(),
  qty: z.number().int().min(1).max(30).default(1),
});
const UpdateDto = z.object({
  qty: z.number().int().min(0).max(30),
});

cartRouter.use(authenticate, requireRole("customer"));

cartRouter.get(
  "/",
  asyncHandler(async (req, res) => ok(res, await svc.get(req.user!.id))),
);

cartRouter.post(
  "/items",
  validate(AddDto),
  asyncHandler(async (req, res) =>
    ok(res, await svc.addItem(req.user!.id, req.body.itemId, req.body.qty)),
  ),
);

cartRouter.patch(
  "/items/:itemId",
  validate(UpdateDto),
  asyncHandler(async (req, res) =>
    ok(res, await svc.updateItem(req.user!.id, req.params.itemId, req.body.qty)),
  ),
);

cartRouter.delete(
  "/",
  asyncHandler(async (req, res) => ok(res, await svc.clear(req.user!.id))),
);
