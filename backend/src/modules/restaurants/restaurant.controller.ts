import { Router } from "express";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { validate } from "@/common/validate";
import { ListRestaurantsQuery } from "./restaurant.dto";
import * as svc from "./restaurant.service";

export const restaurantRouter = Router();

restaurantRouter.get(
  "/",
  validate(ListRestaurantsQuery, "query"),
  asyncHandler(async (req, res) => {
    const out = await svc.list(req.query as unknown as import("./restaurant.dto").ListRestaurantsInput);
    return ok(res, out);
  }),
);

restaurantRouter.get(
  "/cuisines",
  asyncHandler(async (_req, res) => {
    const out = await svc.cuisines();
    return ok(res, out);
  }),
);

restaurantRouter.get(
  "/:slugOrId",
  asyncHandler(async (req, res) => {
    const out = await svc.detail(req.params.slugOrId);
    return ok(res, out);
  }),
);
