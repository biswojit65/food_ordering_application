import { EventEmitter } from "events";
import { redis, createSubscriber } from "@/infrastructure/redis/redis";
import { logger } from "@/infrastructure/logger/logger";
import { EventChannel, EventType } from "@/constants";

/**
 * Cross-process event bus backed by Redis pub/sub. In a multi-instance
 * deployment, any instance can publish and all subscribed instances receive
 * the event — enabling websocket fan-out without sticky sessions.
 */

const local = new EventEmitter();
local.setMaxListeners(100);

export type DomainEvent =
  | { type: typeof EventType.OrderCreated; orderId: string; customerId: string; restaurantId: string }
  | {
      type: typeof EventType.OrderStatusChanged;
      orderId: string;
      status: string;
      customerId: string;
      restaurantId: string;
    }
  | { type: typeof EventType.OrderLocationUpdate; orderId: string; lat: number; lng: number }
  | { type: typeof EventType.PaymentSettled; orderId: string; paymentId: string }
  | { type: typeof EventType.NotificationCreated; userId: string; notificationId: string };

let started = false;

export async function startEventBus(): Promise<void> {
  if (started) return;
  started = true;
  const sub = createSubscriber();
  await sub.subscribe(EventChannel.DomainBus);
  sub.on("message", (_channel, raw) => {
    try {
      const evt = JSON.parse(raw) as DomainEvent;
      local.emit(evt.type, evt);
      local.emit("*", evt);
    } catch (err) {
      logger.warn("bad event payload", { err: (err as Error).message });
    }
  });
  logger.info("event bus started");
}

export async function publish(event: DomainEvent): Promise<void> {
  await redis.publish(EventChannel.DomainBus, JSON.stringify(event));
}

export function on<T extends DomainEvent["type"]>(
  type: T,
  handler: (evt: Extract<DomainEvent, { type: T }>) => void,
): () => void {
  local.on(type, handler as never);
  return () => local.off(type, handler as never);
}

export function onAny(handler: (evt: DomainEvent) => void): () => void {
  local.on("*", handler);
  return () => local.off("*", handler);
}
