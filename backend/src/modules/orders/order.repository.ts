import type { PoolClient } from "pg";
import { query } from "@/infrastructure/db/pool";
import type { OrderStatusType } from "./order.dto";

export interface OrderRow {
  id: string;
  customer_id: string;
  restaurant_id: string;
  delivery_partner_id: string | null;
  status: OrderStatusType;
  subtotal_cents: number;
  delivery_cents: number;
  tax_cents: number;
  total_cents: number;
  payment_method: string;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  delivery_address: {
    line1: string;
    city: string;
    pincode: string;
    instructions?: string;
    lat?: number;
    lng?: number;
  };
  version: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  menu_item_id: string;
  name_snapshot: string;
  price_cents_snapshot: number;
  qty: number;
}

export async function insertOrder(
  c: PoolClient,
  input: {
    customerId: string;
    restaurantId: string;
    subtotalCents: number;
    deliveryCents: number;
    taxCents: number;
    totalCents: number;
    paymentMethod: string;
    deliveryAddress: OrderRow["delivery_address"];
  },
): Promise<OrderRow> {
  const r = await c.query<OrderRow>(
    `INSERT INTO orders (customer_id, restaurant_id, status, subtotal_cents,
        delivery_cents, tax_cents, total_cents, payment_method, payment_status, delivery_address)
     VALUES ($1,$2,'pending',$3,$4,$5,$6,$7,'pending',$8)
     RETURNING *`,
    [
      input.customerId,
      input.restaurantId,
      input.subtotalCents,
      input.deliveryCents,
      input.taxCents,
      input.totalCents,
      input.paymentMethod,
      input.deliveryAddress,
    ],
  );
  return r.rows[0];
}

export async function insertOrderItems(
  c: PoolClient,
  orderId: string,
  items: { menuItemId: string; name: string; priceCents: number; qty: number }[],
): Promise<void> {
  if (!items.length) return;
  const values: string[] = [];
  const params: unknown[] = [];
  items.forEach((it, i) => {
    const b = i * 5;
    values.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5})`);
    params.push(orderId, it.menuItemId, it.name, it.priceCents, it.qty);
  });
  await c.query(
    `INSERT INTO order_items (order_id, menu_item_id, name_snapshot, price_cents_snapshot, qty)
     VALUES ${values.join(",")}`,
    params,
  );
}

export async function appendStatusHistory(
  c: PoolClient,
  orderId: string,
  status: OrderStatusType,
  actorId: string | null,
): Promise<void> {
  await c.query(
    "INSERT INTO order_status_history (order_id, status, actor_id) VALUES ($1,$2,$3)",
    [orderId, status, actorId],
  );
}

export async function findById(id: string): Promise<OrderRow | null> {
  const r = await query<OrderRow>("SELECT * FROM orders WHERE id = $1", [id]);
  return r.rows[0] ?? null;
}

export async function findItemsByOrder(orderId: string): Promise<OrderItemRow[]> {
  const r = await query<OrderItemRow>(
    "SELECT * FROM order_items WHERE order_id = $1 ORDER BY id",
    [orderId],
  );
  return r.rows;
}

export async function findHistory(orderId: string) {
  const r = await query<{ status: OrderStatusType; actor_id: string | null; created_at: string }>(
    "SELECT status, actor_id, created_at FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC",
    [orderId],
  );
  return r.rows;
}

/**
 * Optimistic status transition. Caller supplies the expected current version;
 * if the DB row has advanced, the update fails and caller retries or rejects.
 */
export async function transitionStatus(
  orderId: string,
  nextStatus: OrderStatusType,
  expectedVersion: number,
): Promise<OrderRow | null> {
  const r = await query<OrderRow>(
    `UPDATE orders
        SET status = $2,
            version = version + 1,
            updated_at = now()
      WHERE id = $1 AND version = $3
      RETURNING *`,
    [orderId, nextStatus, expectedVersion],
  );
  return r.rows[0] ?? null;
}

export async function setPaymentStatus(
  orderId: string,
  status: "pending" | "paid" | "failed" | "refunded",
): Promise<void> {
  await query("UPDATE orders SET payment_status = $1, updated_at = now() WHERE id = $2", [
    status,
    orderId,
  ]);
}

export async function assignDeliveryPartner(orderId: string, partnerId: string): Promise<void> {
  await query(
    "UPDATE orders SET delivery_partner_id = $1, updated_at = now() WHERE id = $2",
    [partnerId, orderId],
  );
}

export async function listAvailable(opts: { page: number; pageSize: number }) {
  const list = await query<OrderRow>(
    `SELECT * FROM orders
     WHERE status = 'ready_for_pickup' AND delivery_partner_id IS NULL
     ORDER BY created_at ASC
     LIMIT $1 OFFSET $2`,
    [opts.pageSize, (opts.page - 1) * opts.pageSize],
  );
  const count = await query<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM orders
     WHERE status = 'ready_for_pickup' AND delivery_partner_id IS NULL`,
  );
  return { items: list.rows, total: count.rows[0]?.c ?? 0 };
}

export async function listForUser(
  userId: string,
  role: string,
  opts: { status?: OrderStatusType; page: number; pageSize: number },
) {
  const where: string[] = [];
  const params: unknown[] = [];

  if (role === "customer") {
    params.push(userId);
    where.push(`customer_id = $${params.length}`);
  } else if (role === "delivery_partner") {
    params.push(userId);
    where.push(`delivery_partner_id = $${params.length}`);
  } else if (role === "restaurant_owner") {
    params.push(userId);
    where.push(`restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = $${params.length})`);
  }
  if (opts.status) {
    params.push(opts.status);
    where.push(`status = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  params.push(opts.pageSize);
  params.push((opts.page - 1) * opts.pageSize);

  const list = await query<OrderRow>(
    `SELECT * FROM orders ${whereSql}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  const count = await query<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM orders ${whereSql}`,
    params.slice(0, params.length - 2),
  );
  return { items: list.rows, total: count.rows[0]?.c ?? 0 };
}
