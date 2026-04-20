export const QueueName = {
  Orders: "orders",
  Notifications: "notifications",
  Payments: "payments",
} as const;

export type QueueNameType = (typeof QueueName)[keyof typeof QueueName];

export const JobName = {
  OrderCreated: "order.created",
  OrderStatusChanged: "order.status_changed",
  PaymentAuthorize: "payment.authorize",
} as const;

export type JobNameType = (typeof JobName)[keyof typeof JobName];
