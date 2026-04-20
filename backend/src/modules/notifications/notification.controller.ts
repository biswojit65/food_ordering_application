import { Router } from "express";
import { z } from "zod";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { validate } from "@/common/validate";
import { authenticate } from "@/middleware/auth";
import * as svc from "./notification.service";

export const notificationRouter = Router();

const ListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  unreadOnly: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((v) => v === "true"),
});

notificationRouter.use(authenticate);

notificationRouter.get(
  "/",
  validate(ListQuery, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as { page: number; pageSize: number; unreadOnly?: boolean };
    const out = await svc.listForUser(req.user!.id, q);
    return ok(res, out);
  }),
);

notificationRouter.post(
  "/:id/read",
  asyncHandler(async (req, res) => {
    await svc.markRead(req.user!.id, req.params.id);
    return ok(res, { success: true });
  }),
);

notificationRouter.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    await svc.markAllRead(req.user!.id);
    return ok(res, { success: true });
  }),
);
