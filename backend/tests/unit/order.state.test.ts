import { canTransition, terminal } from "@/modules/orders/order.state";

describe("order.state FSM", () => {
  describe("terminal()", () => {
    it("flags delivered and cancelled as terminal", () => {
      expect(terminal("delivered")).toBe(true);
      expect(terminal("cancelled")).toBe(true);
    });

    it.each(["pending", "confirmed", "preparing", "ready_for_pickup", "out_for_delivery"] as const)(
      "does not flag %s as terminal",
      (s) => expect(terminal(s)).toBe(false),
    );
  });

  describe("canTransition()", () => {
    it("allows owner to confirm a pending order", () => {
      expect(canTransition("pending", "confirmed", "restaurant_owner")).toBe(true);
    });

    it("allows admin to confirm a pending order", () => {
      expect(canTransition("pending", "confirmed", "admin")).toBe(true);
    });

    it("forbids customers from confirming their own order", () => {
      expect(canTransition("pending", "confirmed", "customer")).toBe(false);
    });

    it("allows a customer to cancel a pending order", () => {
      expect(canTransition("pending", "cancelled", "customer")).toBe(true);
    });

    it("forbids cancellation once preparing", () => {
      expect(canTransition("preparing", "cancelled", "customer")).toBe(false);
    });

    it("allows rider to move ready → out_for_delivery", () => {
      expect(canTransition("ready_for_pickup", "out_for_delivery", "delivery_partner")).toBe(true);
    });

    it("forbids the rider from jumping preparing → delivered", () => {
      expect(canTransition("preparing", "delivered", "delivery_partner")).toBe(false);
    });

    it("forbids transitions out of a terminal state", () => {
      expect(canTransition("delivered", "pending", "admin")).toBe(false);
      expect(canTransition("cancelled", "preparing", "admin")).toBe(false);
    });
  });
});
