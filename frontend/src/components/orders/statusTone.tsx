import type { OrderStatus } from "@/services/types";

export function statusTone(s: OrderStatus): "default" | "success" | "warning" | "destructive" | "secondary" {
  switch (s) {
    case "delivered":
      return "success";
    case "cancelled":
      return "destructive";
    case "out_for_delivery":
    case "ready_for_pickup":
      return "default";
    case "preparing":
    case "confirmed":
      return "warning";
    default:
      return "secondary";
  }
}
