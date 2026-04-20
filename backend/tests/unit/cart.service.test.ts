jest.mock("@/infrastructure/redis/redis", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const IoRedisMock = require("ioredis-mock");
  const shared = new IoRedisMock();
  return {
    redis: shared,
    createSubscriber: () => new IoRedisMock(),
    createQueueConnection: () => new IoRedisMock(),
  };
});

jest.mock("@/modules/menu/menu.repository", () => ({
  findById: jest.fn(),
  findManyByIds: jest.fn(),
}));

import * as cart from "@/modules/cart/cart.service";
import { redis } from "@/infrastructure/redis/redis";
import * as menu from "@/modules/menu/menu.repository";
import { BadRequestError, NotFoundError } from "@/common/errors";

const MENU_ITEM = (id: string, priceCents = 20000, restaurantId = "rest-1") => ({
  id,
  restaurant_id: restaurantId,
  name: `Item ${id}`,
  description: null,
  price_cents: priceCents,
  category: "Mains",
  is_veg: false,
  is_available: true,
  image_url: null,
  created_at: new Date().toISOString(),
});

describe("cart.service", () => {
  const USER = "user-1";

  beforeEach(() => {
    (menu.findById as jest.Mock).mockReset();
    (menu.findManyByIds as jest.Mock).mockReset();
  });

  afterEach(async () => {
    await redis.flushall();
  });

  it("returns an empty cart for a new user", async () => {
    const state = await cart.get(USER);
    expect(state.items).toEqual([]);
    expect(state.totalCents).toBe(0);
    expect(state.restaurantId).toBeNull();
  });

  it("addItem adds items and prices them from the menu source of truth", async () => {
    const item = MENU_ITEM("m1", 25000);
    (menu.findById as jest.Mock).mockResolvedValue(item);
    (menu.findManyByIds as jest.Mock).mockResolvedValue([item]);

    const result = await cart.addItem(USER, "m1", 2);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ id: "m1", qty: 2, lineTotalCents: 50000 });
    expect(result.subtotalCents).toBe(50000);
    expect(result.deliveryCents).toBe(0); // >= ₹500 → free delivery
    expect(result.totalCents).toBe(50000 + 0 + Math.round(50000 * 0.05));
  });

  it("rejects mixing items from different restaurants", async () => {
    const a = MENU_ITEM("a", 10000, "rest-1");
    const b = MENU_ITEM("b", 10000, "rest-2");
    (menu.findById as jest.Mock)
      .mockResolvedValueOnce(a)
      .mockResolvedValueOnce(b);
    (menu.findManyByIds as jest.Mock).mockResolvedValueOnce([a]).mockResolvedValueOnce([a]);
    await cart.addItem(USER, "a", 1);
    await expect(cart.addItem(USER, "b", 1)).rejects.toBeInstanceOf(BadRequestError);
  });

  it("rejects unavailable items", async () => {
    const item = { ...MENU_ITEM("m1"), is_available: false };
    (menu.findById as jest.Mock).mockResolvedValue(item);
    await expect(cart.addItem(USER, "m1", 1)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects invalid quantities", async () => {
    await expect(cart.addItem(USER, "m1", 0)).rejects.toBeInstanceOf(BadRequestError);
    await expect(cart.addItem(USER, "m1", 999)).rejects.toBeInstanceOf(BadRequestError);
  });

  it("updateItem with qty=0 removes the line and clears restaurant when empty", async () => {
    const item = MENU_ITEM("m1", 10000);
    (menu.findById as jest.Mock).mockResolvedValue(item);
    (menu.findManyByIds as jest.Mock).mockResolvedValue([item]);
    await cart.addItem(USER, "m1", 2);

    (menu.findManyByIds as jest.Mock).mockResolvedValue([]);
    const afterRemove = await cart.updateItem(USER, "m1", 0);
    expect(afterRemove.items).toEqual([]);
    expect(afterRemove.restaurantId).toBeNull();
  });

  it("clear() empties the cart", async () => {
    const item = MENU_ITEM("m1");
    (menu.findById as jest.Mock).mockResolvedValue(item);
    (menu.findManyByIds as jest.Mock).mockResolvedValue([item]);
    await cart.addItem(USER, "m1", 1);

    const cleared = await cart.clear(USER);
    expect(cleared.items).toEqual([]);
  });

  it("charges delivery fee for subtotals under ₹500", async () => {
    const item = MENU_ITEM("m1", 10000); // ₹100
    (menu.findById as jest.Mock).mockResolvedValue(item);
    (menu.findManyByIds as jest.Mock).mockResolvedValue([item]);

    const state = await cart.addItem(USER, "m1", 1);
    expect(state.deliveryCents).toBe(399);
  });
});
