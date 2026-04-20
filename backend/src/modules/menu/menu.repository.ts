import { query } from "@/infrastructure/db/pool";

export interface MenuItemRow {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  category: string;
  is_veg: boolean;
  is_available: boolean;
  image_url: string | null;
  created_at: string;
}

export async function listByRestaurant(
  restaurantId: string,
  onlyAvailable = false,
): Promise<MenuItemRow[]> {
  const sql = `
    SELECT * FROM menu_items
    WHERE restaurant_id = $1
      ${onlyAvailable ? "AND is_available = true" : ""}
    ORDER BY category, name`;
  const r = await query<MenuItemRow>(sql, [restaurantId]);
  return r.rows;
}

export async function findById(id: string): Promise<MenuItemRow | null> {
  const r = await query<MenuItemRow>("SELECT * FROM menu_items WHERE id = $1", [id]);
  return r.rows[0] ?? null;
}

export async function findManyByIds(ids: string[]): Promise<MenuItemRow[]> {
  if (ids.length === 0) return [];
  const r = await query<MenuItemRow>("SELECT * FROM menu_items WHERE id = ANY($1::uuid[])", [ids]);
  return r.rows;
}

export async function create(input: {
  restaurantId: string;
  name: string;
  description?: string;
  priceCents: number;
  category: string;
  isVeg: boolean;
  imageUrl?: string;
}): Promise<MenuItemRow> {
  const r = await query<MenuItemRow>(
    `INSERT INTO menu_items (restaurant_id, name, description, price_cents, category, is_veg, image_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [
      input.restaurantId,
      input.name,
      input.description ?? null,
      input.priceCents,
      input.category,
      input.isVeg,
      input.imageUrl ?? null,
    ],
  );
  return r.rows[0];
}

export async function update(
  id: string,
  patch: {
    name?: string;
    description?: string;
    priceCents?: number;
    category?: string;
    isVeg?: boolean;
    isAvailable?: boolean;
    imageUrl?: string;
  },
): Promise<MenuItemRow | null> {
  const r = await query<MenuItemRow>(
    `UPDATE menu_items SET
       name = COALESCE($2, name),
       description = COALESCE($3, description),
       price_cents = COALESCE($4, price_cents),
       category = COALESCE($5, category),
       is_veg = COALESCE($6, is_veg),
       is_available = COALESCE($7, is_available),
       image_url = COALESCE($8, image_url)
     WHERE id = $1 RETURNING *`,
    [
      id,
      patch.name ?? null,
      patch.description ?? null,
      patch.priceCents ?? null,
      patch.category ?? null,
      patch.isVeg ?? null,
      patch.isAvailable ?? null,
      patch.imageUrl ?? null,
    ],
  );
  return r.rows[0] ?? null;
}

export async function remove(id: string): Promise<void> {
  await query("DELETE FROM menu_items WHERE id = $1", [id]);
}
