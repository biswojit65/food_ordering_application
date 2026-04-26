import { withTx, query } from "@/infrastructure/db/pool";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "@/common/errors";
import { publish } from "@/infrastructure/events/eventBus";
import { getQueue } from "@/infrastructure/queue/queues";
import { redis } from "@/infrastructure/redis/redis";
import * as cart from "@/modules/cart/cart.service";
import * as menu from "@/modules/menu/menu.repository";
import * as repo from "./order.repository";
import { canTransition, terminal } from "./order.state";
import type { CreateOrderInput, OrderStatusType } from "./order.dto";
import type { Role } from "@/common/types";
import { EventType, JobName, QueueName, RedisKey, Ttl } from "@/constants";

function publicOrder(o: repo.OrderRow, items: repo.OrderItemRow[] = []) {
  return {
    id: o.id,
    customerId: o.customer_id,
    restaurantId: o.restaurant_id,
    deliveryPartnerId: o.delivery_partner_id,
    status: o.status,
    subtotalCents: o.subtotal_cents,
    deliveryCents: o.delivery_cents,
    taxCents: o.tax_cents,
    totalCents: o.total_cents,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    deliveryAddress: o.delivery_address,
    version: o.version,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    items: items.map((i) => ({
      id: i.id,
      menuItemId: i.menu_item_id,
      name: i.name_snapshot,
      priceCents: i.price_cents_snapshot,
      qty: i.qty,
    })),
  };
}

export async function create(customerId: string, input: CreateOrderInput) {
  // Re-price from source of truth to defend against stale client totals.
  const priced = await cart.get(customerId);
  if (!priced.items.length || !priced.restaurantId) {
    throw new BadRequestError("Cart is empty");
  }
  const unavailable = priced.items.filter((i) => !i.isAvailable);
  if (unavailable.length) throw new ConflictError("Some items are unavailable", { unavailable });

  // Lookup fresh snapshots for order_items integrity.
  const fresh = await menu.findManyByIds(priced.items.map((i) => i.id));
  const freshMap = new Map(fresh.map((f) => [f.id, f]));

  const order = await withTx(async (c) => {
    const o = await repo.insertOrder(c, {
      customerId,
      restaurantId: priced.restaurantId!,
      subtotalCents: priced.subtotalCents,
      deliveryCents: priced.deliveryCents,
      taxCents: priced.taxCents,
      totalCents: priced.totalCents,
      paymentMethod: input.paymentMethod,
      deliveryAddress: input.deliveryAddress,
    });

    await repo.insertOrderItems(
      c,
      o.id,
      priced.items.map((i) => {
        const f = freshMap.get(i.id)!;
        return {
          menuItemId: f.id,
          name: f.name,
          priceCents: f.price_cents,
          qty: i.qty,
        };
      }),
    );

    await repo.appendStatusHistory(c, o.id, "pending", customerId);
    return o;
  });

  await cart.clear(customerId);

  // Push into the order pipeline (payment authorization + restaurant notification).
  // BullMQ disallows ':' in custom job ids — dedupe by orderId alone.
  await getQueue(QueueName.Orders).add(
    JobName.OrderCreated,
    { orderId: order.id },
    { jobId: `order-created-${order.id}` },
  );

  await publish({
    type: EventType.OrderCreated,
    orderId: order.id,
    customerId,
    restaurantId: order.restaurant_id,
  });

  const items = await repo.findItemsByOrder(order.id);
  return publicOrder(order, items);
}

export async function get(userId: string, role: Role, orderId: string) {
  const o = await repo.findById(orderId);
  if (!o) throw new NotFoundError();
  assertVisibility(o, userId, role);
  const items = await repo.findItemsByOrder(orderId);
  const history = await repo.findHistory(orderId);
  const loc = await redis.get(RedisKey.orderLocation(orderId));
  return {
    ...publicOrder(o, items),
    history,
    liveLocation: loc ? (JSON.parse(loc) as { lat: number; lng: number; at: string }) : null,
  };
}

export async function list(
  userId: string,
  role: Role,
  opts: { status?: OrderStatusType; page: number; pageSize: number },
) {
  const { items, total } = await repo.listForUser(userId, role, opts);
  return {
    items: items.map((o) => publicOrder(o)),
    page: opts.page,
    pageSize: opts.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / opts.pageSize)),
  };
}

export async function updateStatus(
  userId: string,
  role: Role,
  orderId: string,
  nextStatus: OrderStatusType,
) {
  // Retry loop bounds optimistic concurrency retries.
  for (let attempt = 0; attempt < 3; attempt++) {
    const o = await repo.findById(orderId);
    if (!o) throw new NotFoundError();
    assertVisibility(o, userId, role);
    if (terminal(o.status)) throw new ConflictError(`Order already ${o.status}`);
    if (!canTransition(o.status, nextStatus, role)) {
      throw new ForbiddenError(`Cannot transition ${o.status} -> ${nextStatus}`);
    }

    const updated = await repo.transitionStatus(orderId, nextStatus, o.version);
    if (!updated) continue; // lost race, retry

    await withTx(async (c) => {
      await repo.appendStatusHistory(c, orderId, nextStatus, userId);
    });

    await publish({
      type: EventType.OrderStatusChanged,
      orderId,
      status: nextStatus,
      customerId: updated.customer_id,
      restaurantId: updated.restaurant_id,
    });

    await getQueue(QueueName.Notifications).add(JobName.OrderStatusChanged, {
      orderId,
      status: nextStatus,
      customerId: updated.customer_id,
    });

    return publicOrder(updated);
  }
  throw new ConflictError("Order is being updated by another actor. Retry.");
}

export async function getAvailable(opts: { page: number; pageSize: number }) {
  const { items, total } = await repo.listAvailable(opts);
  return {
    items: items.map((o) => publicOrder(o)),
    page: opts.page,
    pageSize: opts.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / opts.pageSize)),
  };
}

export async function cancel(userId: string, role: Role, orderId: string) {
  return updateStatus(userId, role, orderId, "cancelled");
}

export async function updateLocation(
  userId: string,
  role: Role,
  orderId: string,
  lat: number,
  lng: number,
) {
  const o = await repo.findById(orderId);
  if (!o) throw new NotFoundError();
  if (role !== "admin" && o.delivery_partner_id !== userId) {
    throw new ForbiddenError("Not your delivery");
  }
  if (o.status !== "out_for_delivery") {
    throw new BadRequestError("Order is not in delivery");
  }
  const payload = { lat, lng, at: new Date().toISOString() };
  await redis.set(
    RedisKey.orderLocation(orderId),
    JSON.stringify(payload),
    "EX",
    Ttl.orderLocation,
  );
  await publish({ type: EventType.OrderLocationUpdate, orderId, lat, lng });
  return payload;
}

export async function claim(partnerId: string, orderId: string) {
  // Pessimistic row lock — one delivery partner can claim a ready-for-pickup order.
  return withTx(async (c) => {
    const r = await c.query<repo.OrderRow>(
      "SELECT * FROM orders WHERE id = $1 FOR UPDATE",
      [orderId],
    );
    const o = r.rows[0];
    if (!o) throw new NotFoundError();
    if (o.delivery_partner_id) throw new ConflictError("Already claimed");
    if (o.status !== "ready_for_pickup") {
      throw new BadRequestError("Order is not ready for pickup");
    }
    await c.query(
      "UPDATE orders SET delivery_partner_id = $1, updated_at = now() WHERE id = $2",
      [partnerId, orderId],
    );
    return { claimed: true, orderId };
  });
}

/* ----------------------------- helpers ----------------------------- */

function assertVisibility(o: repo.OrderRow, userId: string, role: Role): void {
  if (role === "admin") return;
  if (role === "customer" && o.customer_id === userId) return;
  if (role === "delivery_partner" && o.delivery_partner_id === userId) return;
  if (role === "restaurant_owner") {
    // Validate ownership lazily — one-off query beats a join for isolated reads.
    return void validateOwner(o.restaurant_id, userId);
  }
  throw new ForbiddenError();
}

async function validateOwner(restaurantId: string, userId: string): Promise<void> {
  const r = await query<{ owner_id: string }>(
    "SELECT owner_id FROM restaurants WHERE id = $1",
    [restaurantId],
  );
  if (r.rows[0]?.owner_id !== userId) throw new ForbiddenError();
}
