"use client";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/notification.service";
import { useSocket } from "@/providers/SocketProvider";
import { useAuth } from "./useAuth";
import { toast } from "sonner";
import { QueryKey, WsEvent } from "@/constants";

export function useNotifications() {
  const qc = useQueryClient();
  const { socket } = useSocket();
  const { isAuthenticated } = useAuth();

  const query = useQuery({
    queryKey: QueryKey.notifications(),
    queryFn: () => NotificationService.list({ pageSize: 30 }),
    enabled: isAuthenticated,
    staleTime: 15 * 1000,
  });

  useEffect(() => {
    if (!socket) return;
    const onCreated = () => {
      qc.invalidateQueries({ queryKey: QueryKey.notifications() });
      toast.info("You have a new notification");
    };
    socket.on(WsEvent.NotificationCreated, onCreated);
    return () => {
      socket.off(WsEvent.NotificationCreated, onCreated);
    };
  }, [socket, qc]);

  return query;
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => NotificationService.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QueryKey.notifications() }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => NotificationService.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: QueryKey.notifications() }),
  });
}
