jest.mock("@/lib/apiClient", () => ({
  request: jest.fn(),
}));

import { CartService } from "./cart.service";
import { request } from "@/lib/apiClient";
import { ApiPath } from "@/constants";

const req = request as unknown as jest.Mock;

describe("CartService", () => {
  beforeEach(() => req.mockReset());

  it("GET /cart", async () => {
    req.mockResolvedValueOnce({ items: [] });
    await CartService.get();
    expect(req).toHaveBeenCalledWith("GET", ApiPath.cart.root);
  });

  it("POST /cart/items with itemId + qty", async () => {
    req.mockResolvedValueOnce({ items: [] });
    await CartService.add("menu-1", 2);
    expect(req).toHaveBeenCalledWith("POST", ApiPath.cart.items, { itemId: "menu-1", qty: 2 });
  });

  it("PATCH /cart/items/:id", async () => {
    req.mockResolvedValueOnce({ items: [] });
    await CartService.update("menu-1", 0);
    expect(req).toHaveBeenCalledWith("PATCH", ApiPath.cart.item("menu-1"), { qty: 0 });
  });

  it("DELETE /cart", async () => {
    req.mockResolvedValueOnce({ items: [] });
    await CartService.clear();
    expect(req).toHaveBeenCalledWith("DELETE", ApiPath.cart.root);
  });
});
