import { redis } from "@/infrastructure/redis/redis";
import { BadRequestError, NotFoundError } from "@/common/errors";
import * as menu from "@/modules/menu/menu.repository";
import { RedisKey, Ttl } from "@/constants";

/**
 * Cart lives in Redis — ephemeral, read/write-heavy, tied to the user session.
 * Source-of-truth for checkout is recomputed server-side against menu_items.
 * Cart shape: { restaurantId, items: { [itemId]: qty } }
 */

type CartState = { restaurantId: string | null; items: Record<string, number> };

const key = (userId: string) => RedisKey.cart(userId);

async function load(userId: string): Promise<CartState> {
  const raw = await redis.get(key(userId));
  if (!raw) return { restaurantId: null, items: {} };
  try {
    return JSON.parse(raw) as CartState;
  } catch {
    return { restaurantId: null, items: {} };
  }
}

async function save(userId: string, state: CartState) {
  await redis.set(key(userId), JSON.stringify(state), "EX", Ttl.cartDays);
}

async function priceCart(state: CartState) {
  const ids = Object.keys(state.items);
  if (!ids.length) {
    return {
      restaurantId: state.restaurantId,
      items: [],
      subtotalCents: 0,
      deliveryCents: 0,
      taxCents: 0,
      totalCents: 0,
    };
  }
  const rows = await menu.findManyByIds(ids);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const items = ids.map((id) => {
    const m = byId.get(id);
    if (!m) return null;
    const qty = state.items[id];
    return {
      id: m.id,
      name: m.name,
      priceCents: m.price_cents,
      qty,
      lineTotalCents: m.price_cents * qty,
      imageUrl: m.image_url,
      isAvailable: m.is_available,
    };
  }).filter(Boolean) as {
    id: string; name: string; priceCents: number; qty: number;
    lineTotalCents: number; imageUrl: string | null; isAvailable: boolean;
  }[];

  const subtotalCents = items.reduce((s, i) => s + i.lineTotalCents, 0);
  // Free delivery over ₹500 (50,000 paise). Under that, flat ₹3.99.
  const FREE_DELIVERY_THRESHOLD_CENTS = 50_000;
  const FLAT_DELIVERY_CENTS = 399;
  const deliveryCents =
    subtotalCents === 0
      ? 0
      : subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS
        ? 0
        : FLAT_DELIVERY_CENTS;
  const taxCents = Math.round(subtotalCents * 0.05);
  const totalCents = subtotalCents + deliveryCents + taxCents;

  return {
    restaurantId: state.restaurantId,
    items,
    subtotalCents,
    deliveryCents,
    taxCents,
    totalCents,
  };
}

export async function get(userId: string) {
  return priceCart(await load(userId));
}

export async function addItem(userId: string, itemId: string, qty: number) {
  if (qty <= 0 || qty > 30) throw new BadRequestError("Invalid quantity");
  const state = await load(userId);
  const item = await menu.findById(itemId);
  if (!item || !item.is_available) throw new NotFoundError("Item unavailable");
  // Enforce single-restaurant rule. Cross-restaurant carts require /clear first.
  if (state.restaurantId && state.restaurantId !== item.restaurant_id) {
    throw new BadRequestError("Cart contains items from another restaurant. Clear it first.");
  }
  state.restaurantId = item.restaurant_id;
  state.items[itemId] = (state.items[itemId] ?? 0) + qty;
  await save(userId, state);
  return priceCart(state);
}

export async function updateItem(userId: string, itemId: string, qty: number) {
  if (qty < 0 || qty > 30) throw new BadRequestError("Invalid quantity");
  const state = await load(userId);
  if (!state.items[itemId]) throw new NotFoundError("Not in cart");
  if (qty === 0) delete state.items[itemId];
  else state.items[itemId] = qty;
  if (Object.keys(state.items).length === 0) state.restaurantId = null;
  await save(userId, state);
  return priceCart(state);
}

export async function clear(userId: string) {
  await redis.del(key(userId));
  return priceCart({ restaurantId: null, items: {} });
}
