import { Server as HttpServer } from "http";
import { Server as IOServer, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import { logger } from "@/infrastructure/logger/logger";
import { on } from "@/infrastructure/events/eventBus";
import { EventType } from "@/constants";

type JwtPayload = { sub: string; role: string };

export const WS_ROOM = {
  user: (id: string) => `user:${id}`,
  role: (role: string) => `role:${role}`,
  order: (id: string) => `order:${id}`,
} as const;

export const WS_EVENT = {
  SubscribeOrder: "subscribe:order",
  UnsubscribeOrder: "unsubscribe:order",
  OrderCreated: "order.created",
  OrderStatusChanged: "order.status_changed",
  OrderLocationUpdate: "order.location_update",
  NotificationCreated: "notification.created",
  PaymentSettled: "payment.settled",
} as const;

let io: IOServer | null = null;

export function initSocket(server: HttpServer): IOServer {
  if (io) return io;

  io = new IOServer(server, {
    path: "/ws",
    cors: { origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN, credentials: true },
    transports: ["websocket", "polling"],
    pingInterval: 25_000,
    pingTimeout: 60_000,
  });

  // ---- JWT handshake ----
  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      (socket.handshake.query?.token as string | undefined);
    if (!token) return next(new Error("missing token"));
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
      (socket.data as { userId: string; role: string }).userId = payload.sub;
      (socket.data as { userId: string; role: string }).role = payload.role;
      next();
    } catch {
      next(new Error("invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const { userId, role } = socket.data as { userId: string; role: string };
    socket.join(WS_ROOM.user(userId));
    socket.join(WS_ROOM.role(role));
    logger.debug("ws connected", { userId, role });

    socket.on(WS_EVENT.SubscribeOrder, (orderId: string) => {
      if (typeof orderId === "string") socket.join(WS_ROOM.order(orderId));
    });

    socket.on(WS_EVENT.UnsubscribeOrder, (orderId: string) => {
      if (typeof orderId === "string") socket.leave(WS_ROOM.order(orderId));
    });

    socket.on("disconnect", () => logger.debug("ws disconnected", { userId }));
  });

  // ---- bridge domain events -> sockets ----
  on(EventType.OrderCreated, (evt) => {
    io!.to(WS_ROOM.user(evt.customerId)).emit(WS_EVENT.OrderCreated, evt);
    io!.to(WS_ROOM.user(evt.restaurantId)).emit(WS_EVENT.OrderCreated, evt);
    io!.to(WS_ROOM.role("admin")).emit(WS_EVENT.OrderCreated, evt);
  });
  on(EventType.OrderStatusChanged, (evt) => {
    io!.to(WS_ROOM.order(evt.orderId)).emit(WS_EVENT.OrderStatusChanged, evt);
    io!.to(WS_ROOM.user(evt.customerId)).emit(WS_EVENT.OrderStatusChanged, evt);
    io!.to(WS_ROOM.user(evt.restaurantId)).emit(WS_EVENT.OrderStatusChanged, evt);
  });
  on(EventType.OrderLocationUpdate, (evt) => {
    io!.to(WS_ROOM.order(evt.orderId)).emit(WS_EVENT.OrderLocationUpdate, evt);
  });
  on(EventType.NotificationCreated, (evt) => {
    io!.to(WS_ROOM.user(evt.userId)).emit(WS_EVENT.NotificationCreated, evt);
  });
  on(EventType.PaymentSettled, (evt) => {
    io!.to(WS_ROOM.order(evt.orderId)).emit(WS_EVENT.PaymentSettled, evt);
  });

  return io;
}

export function getIO(): IOServer {
  if (!io) throw new Error("socket.io not initialized");
  return io;
}
