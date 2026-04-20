import { query } from "@/infrastructure/db/pool";
import { publish } from "@/infrastructure/events/eventBus";
import { EventType } from "@/constants";

export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  metadata: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export async function create(input: {
  userId: string;
  type: string;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
}): Promise<NotificationRow> {
  const r = await query<NotificationRow>(
    `INSERT INTO notifications (user_id, type, title, body, metadata)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [input.userId, input.type, input.title, input.body, input.metadata ?? {}],
  );
  const n = r.rows[0];
  await publish({ type: EventType.NotificationCreated, userId: n.user_id, notificationId: n.id });
  return n;
}

export async function listForUser(
  userId: string,
  opts: { page: number; pageSize: number; unreadOnly?: boolean },
) {
  const where: string[] = ["user_id = $1"];
  const params: unknown[] = [userId];
  if (opts.unreadOnly) where.push("read_at IS NULL");
  params.push(opts.pageSize);
  params.push((opts.page - 1) * opts.pageSize);
  const list = await query<NotificationRow>(
    `SELECT * FROM notifications
      WHERE ${where.join(" AND ")}
      ORDER BY created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  const count = await query<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM notifications WHERE ${where.join(" AND ")}`,
    [userId, ...(opts.unreadOnly ? [] : [])],
  );
  return { items: list.rows, total: count.rows[0]?.c ?? 0 };
}

export async function markRead(userId: string, id: string): Promise<void> {
  await query(
    "UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2 AND read_at IS NULL",
    [id, userId],
  );
}

export async function markAllRead(userId: string): Promise<void> {
  await query("UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL", [
    userId,
  ]);
}
