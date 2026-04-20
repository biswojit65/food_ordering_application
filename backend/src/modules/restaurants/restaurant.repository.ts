import { query } from "@/infrastructure/db/pool";
import type { ListRestaurantsInput } from "./restaurant.dto";

export interface RestaurantRow {
  id: string;
  owner_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  cuisines: string[];
  address_line: string;
  city: string;
  rating: string; // numeric as string in node-pg
  rating_count: number;
  price_level: number;
  veg_only: boolean;
  delivery_time_min: number;
  cover_image_url: string | null;
  is_active: boolean;
  created_at: string;
}

export async function listRestaurants(
  input: ListRestaurantsInput,
): Promise<{ items: RestaurantRow[]; total: number }> {
  const where: string[] = ["is_active = true"];
  const params: unknown[] = [];

  if (input.q) {
    params.push(`%${input.q}%`);
    where.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`);
  }
  if (input.cuisine) {
    params.push(input.cuisine);
    where.push(`$${params.length} = ANY (cuisines)`);
  }
  if (typeof input.vegOnly === "boolean") {
    params.push(input.vegOnly);
    where.push(`veg_only = $${params.length}`);
  }
  if (typeof input.minRating === "number") {
    params.push(input.minRating);
    where.push(`rating >= $${params.length}`);
  }

  const orderBy =
    input.sort === "deliveryTime"
      ? "delivery_time_min ASC"
      : input.sort === "priceAsc"
        ? "price_level ASC"
        : input.sort === "priceDesc"
          ? "price_level DESC"
          : "rating DESC, rating_count DESC";

  params.push(input.pageSize);
  params.push((input.page - 1) * input.pageSize);

  const listSql = `
    SELECT * FROM restaurants
    WHERE ${where.join(" AND ")}
    ORDER BY ${orderBy}
    LIMIT $${params.length - 1} OFFSET $${params.length}`;

  const countSql = `SELECT COUNT(*)::int AS c FROM restaurants WHERE ${where.join(" AND ")}`;

  const [list, count] = await Promise.all([
    query<RestaurantRow>(listSql, params),
    query<{ c: number }>(countSql, params.slice(0, params.length - 2)),
  ]);

  return { items: list.rows, total: count.rows[0]?.c ?? 0 };
}

export async function findById(id: string): Promise<RestaurantRow | null> {
  const r = await query<RestaurantRow>(
    "SELECT * FROM restaurants WHERE id = $1 AND is_active = true",
    [id],
  );
  return r.rows[0] ?? null;
}

export async function findBySlug(slug: string): Promise<RestaurantRow | null> {
  const r = await query<RestaurantRow>(
    "SELECT * FROM restaurants WHERE slug = $1 AND is_active = true",
    [slug],
  );
  return r.rows[0] ?? null;
}

export async function listCuisines(): Promise<string[]> {
  const r = await query<{ cuisine: string }>(
    "SELECT DISTINCT unnest(cuisines) AS cuisine FROM restaurants WHERE is_active = true ORDER BY 1",
  );
  return r.rows.map((x) => x.cuisine);
}
