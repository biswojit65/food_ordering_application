import type { OrderStatusType } from "./order.dto";
import type { Role } from "@/common/types";

/**
 * Finite state machine for orders. A transition is allowed only if:
 *   (1) the current → next pair is in the map, and
 *   (2) the actor's role is permitted to make that transition.
 * This keeps the logic in one testable place, not sprinkled through the service.
 */
const TRANSITIONS: Record<OrderStatusType, { next: OrderStatusType; roles: Role[] }[]> = {
  pending: [
    { next: "confirmed", roles: ["restaurant_owner", "admin"] },
    { next: "cancelled", roles: ["customer", "restaurant_owner", "admin"] },
  ],
  confirmed: [
    { next: "preparing", roles: ["restaurant_owner", "admin"] },
    { next: "cancelled", roles: ["restaurant_owner", "admin"] },
  ],
  preparing: [{ next: "ready_for_pickup", roles: ["restaurant_owner", "admin"] }],
  ready_for_pickup: [{ next: "out_for_delivery", roles: ["delivery_partner", "admin"] }],
  out_for_delivery: [{ next: "delivered", roles: ["delivery_partner", "admin"] }],
  delivered: [],
  cancelled: [],
};

export function canTransition(
  from: OrderStatusType,
  to: OrderStatusType,
  role: Role,
): boolean {
  return TRANSITIONS[from].some((t) => t.next === to && t.roles.includes(role));
}

export function terminal(status: OrderStatusType): boolean {
  return status === "delivered" || status === "cancelled";
}
