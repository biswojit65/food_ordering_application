import type { Application, Request, Response } from "express";
import { Router } from "express";
import { authRouter } from "./auth/auth.controller";
import { userRouter } from "./users/user.controller";
import { restaurantRouter } from "./restaurants/restaurant.controller";
import { menuRouter } from "./menu/menu.controller";
import { cartRouter } from "./cart/cart.controller";
import { orderRouter } from "./orders/order.controller";
import { notificationRouter } from "./notifications/notification.controller";
import { adminRouter } from "./admin/admin.controller";
import { pool } from "@/infrastructure/db/pool";
import { redis } from "@/infrastructure/redis/redis";
import { ok } from "@/common/response";

export function mountRoutes(app: Application): void {
  const api = Router();

  // ---- health ----
  api.get("/health", (_req: Request, res: Response) =>
    ok(res, { status: "ok", service: "swift-eats-backend", uptime: process.uptime() }),
  );

  api.get("/health/ready", async (_req, res) => {
    const [pg, rd] = await Promise.allSettled([
      pool.query("SELECT 1"),
      redis.ping(),
    ]);
    const pgOk = pg.status === "fulfilled";
    const redisOk = rd.status === "fulfilled";
    const healthy = pgOk && redisOk;
    res.status(healthy ? 200 : 503).json({
      ok: healthy,
      data: {
        postgres: pgOk ? "up" : "down",
        redis: redisOk ? "up" : "down",
      },
    });
  });

  api.use("/auth", authRouter);
  api.use("/users", userRouter);
  api.use("/restaurants", restaurantRouter);
  api.use("/menu", menuRouter);
  api.use("/cart", cartRouter);
  api.use("/orders", orderRouter);
  api.use("/notifications", notificationRouter);
  api.use("/admin", adminRouter);

  app.use("/api", api);
}
