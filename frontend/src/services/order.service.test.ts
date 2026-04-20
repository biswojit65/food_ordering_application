jest.mock("@/lib/apiClient", () => ({
  request: jest.fn(),
}));

import { OrderService } from "./order.service";
import { request } from "@/lib/apiClient";
import { ApiPath } from "@/constants";

const req = request as unknown as jest.Mock;

describe("OrderService", () => {
  beforeEach(() => req.mockReset());

  it("threads the Idempotency-Key on create()", async () => {
    req.mockResolvedValueOnce({ id: "o-1" });
    await OrderService.create(
      {
        deliveryAddress: { line1: "221B", city: "London", pincode: "NW1" },
        paymentMethod: "card",
      },
      "idem-xyz-12345678",
    );
    expect(req).toHaveBeenCalledWith(
      "POST",
      ApiPath.orders.root,
      expect.objectContaining({ paymentMethod: "card" }),
      { idempotencyKey: "idem-xyz-12345678" },
    );
  });

  it("builds a filtered list URL with only non-empty params", async () => {
    req.mockResolvedValueOnce({ items: [], page: 1 });
    await OrderService.list({ status: "preparing", page: 2 });
    const [method, url] = req.mock.calls[0];
    expect(method).toBe("GET");
    expect(url).toContain(ApiPath.orders.root);
    expect(url).toMatch(/status=preparing/);
    expect(url).toMatch(/page=2/);
  });

  it("omits undefined params from the query string", async () => {
    req.mockResolvedValueOnce({ items: [] });
    await OrderService.list({});
    expect(req).toHaveBeenCalledWith("GET", ApiPath.orders.root);
  });

  it("updateStatus sends the status in the body", async () => {
    req.mockResolvedValueOnce({ id: "o" });
    await OrderService.updateStatus("o", "delivered");
    expect(req).toHaveBeenCalledWith("PATCH", ApiPath.orders.status("o"), { status: "delivered" });
  });
});
