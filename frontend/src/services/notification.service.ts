import { request } from "@/lib/apiClient";
import { ApiPath } from "@/constants";
import type { Notification } from "./types";

export const NotificationService = {
  list: (opts: { page?: number; pageSize?: number; unreadOnly?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (opts.page) params.set("page", String(opts.page));
    if (opts.pageSize) params.set("pageSize", String(opts.pageSize));
    if (opts.unreadOnly) params.set("unreadOnly", "true");
    const s = params.toString();
    return request<{ items: Notification[]; total: number }>(
      "GET",
      `${ApiPath.notifications.list}${s ? `?${s}` : ""}`,
    );
  },
  markRead: (id: string) =>
    request<{ success: boolean }>("POST", ApiPath.notifications.markRead(id)),
  markAllRead: () =>
    request<{ success: boolean }>("POST", ApiPath.notifications.markAllRead),
};
