"use client";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { OrderService, CreateOrderInput } from "@/services/order.service";
import type { Order, OrderDetail, OrderStatus } from "@/services/types";
import { ApiError } from "@/lib/apiClient";
import { useSocket } from "@/providers/SocketProvider";
import { QueryKey, WsEvent } from "@/constants";

export function useOrders(opts: { status?: OrderStatus; page?: number; pageSize?: number } = {}) {
  return useQuery({
    queryKey: QueryKey.orders.list(opts as Record<string, unknown>),
    queryFn: () => OrderService.list(opts),
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useAvailableOrders(opts: { page?: number; pageSize?: number } = {}) {
  return useQuery({
    queryKey: ["orders", "available", opts],
    queryFn: () => OrderService.listAvailable(opts),
    staleTime: 10 * 1000,
    refetchInterval: 15 * 1000,
  });
}

export function useClaimOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => OrderService.claim(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders", "available"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Order claimed — head to the restaurant!");
    },
    onError: (e: ApiError) => toast.error(e.message),
  });
}

export function useOrder(id: string | undefined) {
  const qc = useQueryClient();
  const { socket } = useSocket();

  const query = useQuery({
    queryKey: QueryKey.orders.detail(id),
    queryFn: () => OrderService.get(id!),
    enabled: !!id,
    staleTime: 5 * 1000,
  });

  // Live updates: subscribe to this order's room and patch cache on events.
  useEffect(() => {
    if (!socket || !id) return;
    socket.emit(WsEvent.SubscribeOrder, id);

    const onStatus = (evt: { orderId: string; status: OrderStatus }) => {
      if (evt.orderId !== id) return;
      qc.setQueryData<OrderDetail | undefined>(QueryKey.orders.detail(id), (prev) =>
        prev ? { ...prev, status: evt.status } : prev,
      );
      qc.invalidateQueries({ queryKey: ["orders"] });
    };
    const onLoc = (evt: { orderId: string; lat: number; lng: number }) => {
      if (evt.orderId !== id) return;
      qc.setQueryData<OrderDetail | undefined>(QueryKey.orders.detail(id), (prev) =>
        prev
          ? { ...prev, liveLocation: { lat: evt.lat, lng: evt.lng, at: new Date().toISOString() } }
          : prev,
      );
    };

    socket.on(WsEvent.OrderStatusChanged, onStatus);
    socket.on(WsEvent.OrderLocationUpdate, onLoc);

    return () => {
      socket.emit(WsEvent.UnsubscribeOrder, id);
      socket.off(WsEvent.OrderStatusChanged, onStatus);
      socket.off(WsEvent.OrderLocationUpdate, onLoc);
    };
  }, [socket, id, qc]);

  return query;
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => {
      const idem = `order-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      return OrderService.create(input, idem);
    },
    onSuccess: (o: Order) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: QueryKey.cart() });
      toast.success("Order placed");
      return o;
    },
    onError: (e: ApiError) => toast.error(e.message),
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      OrderService.updateStatus(id, status),
    onSuccess: (o) => {
      qc.setQueryData(QueryKey.orders.detail(o.id), (prev: OrderDetail | undefined) =>
        prev ? { ...prev, ...o } : prev,
      );
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (e: ApiError) => toast.error(e.message),
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => OrderService.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
    onError: (e: ApiError) => toast.error(e.message),
  });
}
