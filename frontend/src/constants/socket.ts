export const WsEvent = {
  SubscribeOrder: "subscribe:order",
  UnsubscribeOrder: "unsubscribe:order",
  OrderCreated: "order.created",
  OrderStatusChanged: "order.status_changed",
  OrderLocationUpdate: "order.location_update",
  NotificationCreated: "notification.created",
  PaymentSettled: "payment.settled",
} as const;
