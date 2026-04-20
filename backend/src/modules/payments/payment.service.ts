import { withTx } from "@/infrastructure/db/pool";
import { publish } from "@/infrastructure/events/eventBus";
import * as orderRepo from "@/modules/orders/order.repository";
import { BadRequestError, ConflictError, NotFoundError } from "@/common/errors";
import { EventType } from "@/constants";

/**
 * Integration-ready payment service. The gateway call is a simulated no-op —
 * real providers (Stripe / Razorpay) would be wired here. Key invariants:
 *
 *  - Every payment attempt is wrapped in a DB transaction.
 *  - We record the gateway reference on success to make settlements idempotent.
 *  - `order.status` is advanced via its own FSM (see order.service); this
 *    service only touches `payment_status`.
 */

type Attempt = { success: boolean; gatewayRef: string; failureReason?: string };

async function callGateway(): Promise<Attempt> {
  // Simulated 95% success rate — in prod this is a Stripe PaymentIntent capture.
  const success = Math.random() < 0.95;
  return {
    success,
    gatewayRef: `gw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    failureReason: success ? undefined : "insufficient_funds",
  };
}

export async function authorizeForOrder(orderId: string) {
  return withTx(async (c) => {
    const r = await c.query<orderRepo.OrderRow>(
      "SELECT * FROM orders WHERE id = $1 FOR UPDATE",
      [orderId],
    );
    const order = r.rows[0];
    if (!order) throw new NotFoundError("Order not found");
    if (order.payment_status === "paid") throw new ConflictError("Already paid");
    if (order.payment_method === "cod") {
      // COD — not charged here; flips to paid on delivery.
      return { status: "pending" as const, orderId };
    }

    const attempt = await callGateway();

    await c.query(
      `INSERT INTO payments (order_id, amount_cents, method, status, gateway_ref, failure_reason)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        orderId,
        order.total_cents,
        order.payment_method,
        attempt.success ? "paid" : "failed",
        attempt.gatewayRef,
        attempt.failureReason ?? null,
      ],
    );

    await c.query(
      "UPDATE orders SET payment_status = $1, updated_at = now() WHERE id = $2",
      [attempt.success ? "paid" : "failed", orderId],
    );

    if (attempt.success) {
      await publish({ type: EventType.PaymentSettled, orderId, paymentId: attempt.gatewayRef });
    }

    return {
      status: attempt.success ? ("paid" as const) : ("failed" as const),
      orderId,
      gatewayRef: attempt.gatewayRef,
    };
  });
}

export async function settleOnDelivery(orderId: string) {
  return withTx(async (c) => {
    const r = await c.query<orderRepo.OrderRow>("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [
      orderId,
    ]);
    const order = r.rows[0];
    if (!order) throw new NotFoundError();
    if (order.payment_method !== "cod") throw new BadRequestError("Only COD settles on delivery");
    if (order.payment_status === "paid") return { status: "paid" as const };
    await c.query("UPDATE orders SET payment_status = 'paid', updated_at = now() WHERE id = $1", [
      orderId,
    ]);
    await publish({ type: EventType.PaymentSettled, orderId, paymentId: `cod_${orderId}` });
    return { status: "paid" as const };
  });
}
