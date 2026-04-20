export const EventType = {
  OrderCreated: "order.created",
  OrderStatusChanged: "order.status_changed",
  OrderLocationUpdate: "order.location_update",
  PaymentSettled: "payment.settled",
  NotificationCreated: "notification.created",
} as const;

export const EventChannel = {
  DomainBus: "swift:events",
} as const;

export type EventTypeLiteral = (typeof EventType)[keyof typeof EventType];
