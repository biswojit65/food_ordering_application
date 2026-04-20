import { Router } from "express";
import { z } from "zod";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { authenticate } from "@/middleware/auth";
import { validate } from "@/common/validate";
import { NotFoundError } from "@/common/errors";
import * as repo from "./user.repository";

export const userRouter = Router();

const UpdateProfileDto = z.object({
  name: z.string().min(1).max(120).optional(),
  phone: z.string().min(7).max(20).optional(),
});

userRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const u = await repo.findById(req.user!.id);
    if (!u) throw new NotFoundError();
    return ok(res, {
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      role: u.role,
      totpEnabled: u.totp_enabled,
      createdAt: u.created_at,
    });
  }),
);

userRouter.patch(
  "/me",
  authenticate,
  validate(UpdateProfileDto),
  asyncHandler(async (req, res) => {
    const u = await repo.updateProfile(req.user!.id, req.body);
    if (!u) throw new NotFoundError();
    return ok(res, { id: u.id, name: u.name, phone: u.phone });
  }),
);
