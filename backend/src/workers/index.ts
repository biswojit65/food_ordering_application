import { createWorker } from "@/infrastructure/queue/queues";
import { logger } from "@/infrastructure/logger/logger";
import * as payments from "@/modules/payments/payment.service";
import * as notifications from "@/modules/notifications/notification.service";
import * as orderRepo from "@/modules/orders/order.repository";
import { query } from "@/infrastructure/db/pool";
import { JobName, QueueName } from "@/constants";

/**
 * Background workers co-located with the API for dev simplicity. In production
 * these run in their own containers — the module is deliberately framework-light
 * so you can extract it into a worker service without changes.
 */

type OrderCreatedJob = { orderId: string };
type OrderStatusJob = { orderId: string; status: string; customerId: string };
type PaymentSettleJob = { orderId: string };

const NotificationType = {
  OrderReceived: "order.received",
  orderStatus: (s: string) => `order.${s}`,
} as const;

export function startWorkers(): void {
  // Orders → authorize payment, notify restaurant.
  createWorker<OrderCreatedJob>(
    QueueName.Orders,
    async (job) => {
      const { orderId } = job.data;
      logger.info("worker.orders: processing", { orderId, job: JobName.OrderCreated });
      const order = await orderRepo.findById(orderId);
      if (!order) return;

      await payments.authorizeForOrder(orderId).catch((e) => {
        logger.warn("worker.orders: payment authorize failed", {
          orderId,
          err: (e as Error).message,
        });
      });

      const ownerRow = await query<{ owner_id: string | null }>(
        "SELECT owner_id FROM restaurants WHERE id = $1",
        [order.restaurant_id],
      );
      const ownerId = ownerRow.rows[0]?.owner_id;
      if (ownerId) {
        await notifications.create({
          userId: ownerId,
          type: NotificationType.OrderReceived,
          title: "New order received",
          body: `Order ${orderId.slice(0, 8)} — ${(order.total_cents / 100).toFixed(2)}`,
          metadata: { orderId },
        });
      } else {
        logger.debug("restaurant has no owner — notification skipped", { orderId });
      }
    },
    10,
  );

  // Notifications → fan out status updates to customer.
  createWorker<OrderStatusJob>(
    QueueName.Notifications,
    async (job) => {
      const { orderId, status, customerId } = job.data;
      const nice = status.replace(/_/g, " ");
      await notifications.create({
        userId: customerId,
        type: NotificationType.orderStatus(status),
        title: `Your order is ${nice}`,
        body: `Order #${orderId.slice(0, 8)} — ${nice}`,
        metadata: { orderId, status },
      });
    },
    20,
  );

  // Payments → explicit retry queue for flaky card authorizations.
  createWorker<PaymentSettleJob>(
    QueueName.Payments,
    async (job) => {
      await payments.authorizeForOrder(job.data.orderId);
    },
    5,
  );

  logger.info("background workers started");
}
