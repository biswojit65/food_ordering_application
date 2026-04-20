import { Router } from "express";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { authenticate, requireRole } from "@/middleware/auth";
import { query } from "@/infrastructure/db/pool";
import { redis } from "@/infrastructure/redis/redis";
import { getQueue } from "@/infrastructure/queue/queues";

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole("admin"));

adminRouter.get(
  "/metrics",
  asyncHandler(async (_req, res) => {
    const [users, restaurants, activeOrders, todayOrders, revenue] = await Promise.all([
      query<{ c: number }>("SELECT COUNT(*)::int AS c FROM users"),
      query<{ c: number }>("SELECT COUNT(*)::int AS c FROM restaurants WHERE is_active = true"),
      query<{ c: number }>(
        "SELECT COUNT(*)::int AS c FROM orders WHERE status NOT IN ('delivered','cancelled')",
      ),
      query<{ c: number }>(
        "SELECT COUNT(*)::int AS c FROM orders WHERE created_at >= date_trunc('day', now())",
      ),
      query<{ s: number }>(
        `SELECT COALESCE(SUM(total_cents),0)::bigint AS s FROM orders
           WHERE payment_status = 'paid' AND created_at >= date_trunc('day', now())`,
      ),
    ]);

    const [ordersQ, notificationsQ, paymentsQ] = await Promise.all([
      getQueue("orders").getJobCounts("waiting", "active", "completed", "failed", "delayed"),
      getQueue("notifications").getJobCounts("waiting", "active", "completed", "failed", "delayed"),
      getQueue("payments").getJobCounts("waiting", "active", "completed", "failed", "delayed"),
    ]);

    const redisInfo = await redis.info("memory").catch(() => "");
    const memMatch = redisInfo.match(/used_memory_human:(\S+)/);

    return ok(res, {
      totals: {
        users: users.rows[0].c,
        restaurants: restaurants.rows[0].c,
        activeOrders: activeOrders.rows[0].c,
        ordersToday: todayOrders.rows[0].c,
        revenueTodayCents: Number(revenue.rows[0].s),
      },
      queues: {
        orders: ordersQ,
        notifications: notificationsQ,
        payments: paymentsQ,
      },
      redis: {
        memory: memMatch?.[1] ?? "unknown",
      },
      timestamp: new Date().toISOString(),
    });
  }),
);

adminRouter.get(
  "/orders/recent",
  asyncHandler(async (_req, res) => {
    const r = await query(
      `SELECT o.id, o.status, o.total_cents, o.payment_status, o.created_at,
              u.email AS customer_email, r.name AS restaurant_name
         FROM orders o
         JOIN users u ON u.id = o.customer_id
         JOIN restaurants r ON r.id = o.restaurant_id
        ORDER BY o.created_at DESC
        LIMIT 50`,
    );
    return ok(res, r.rows);
  }),
);
