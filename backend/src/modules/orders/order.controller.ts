import { Router } from "express";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { validate } from "@/common/validate";
import { authenticate, requireRole } from "@/middleware/auth";
import { idempotency } from "@/middleware/idempotency";
import {
  CreateOrderDto,
  ListOrdersQuery,
  LocationUpdateDto,
  UpdateStatusDto,
} from "./order.dto";
import * as svc from "./order.service";

export const orderRouter = Router();

orderRouter.use(authenticate);

orderRouter.post(
  "/",
  requireRole("customer"),
  idempotency,
  validate(CreateOrderDto),
  asyncHandler(async (req, res) => {
    const o = await svc.create(req.user!.id, req.body);
    return ok(res, o, 201);
  }),
);

orderRouter.get(
  "/",
  validate(ListOrdersQuery, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as {
      status?: import("./order.dto").OrderStatusType;
      page: number;
      pageSize: number;
    };
    const out = await svc.list(req.user!.id, req.user!.role, q);
    return ok(res, out);
  }),
);

// Must be before /:id so Express doesn't match "available" as an id param.
orderRouter.get(
  "/available",
  requireRole("delivery_partner", "admin"),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10));
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(String(req.query.pageSize ?? "20"), 10)));
    const out = await svc.getAvailable({ page, pageSize });
    return ok(res, out);
  }),
);

orderRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const o = await svc.get(req.user!.id, req.user!.role, req.params.id);
    return ok(res, o);
  }),
);

orderRouter.patch(
  "/:id/status",
  validate(UpdateStatusDto),
  asyncHandler(async (req, res) => {
    const o = await svc.updateStatus(req.user!.id, req.user!.role, req.params.id, req.body.status);
    return ok(res, o);
  }),
);

orderRouter.post(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    const o = await svc.cancel(req.user!.id, req.user!.role, req.params.id);
    return ok(res, o);
  }),
);

orderRouter.post(
  "/:id/claim",
  requireRole("delivery_partner"),
  asyncHandler(async (req, res) => {
    const out = await svc.claim(req.user!.id, req.params.id);
    return ok(res, out);
  }),
);

orderRouter.post(
  "/:id/location",
  requireRole("delivery_partner", "admin"),
  validate(LocationUpdateDto),
  asyncHandler(async (req, res) => {
    const out = await svc.updateLocation(
      req.user!.id,
      req.user!.role,
      req.params.id,
      req.body.lat,
      req.body.lng,
    );
    return ok(res, out);
  }),
);
