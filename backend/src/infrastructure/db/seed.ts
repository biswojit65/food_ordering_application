import bcrypt from "bcrypt";
import { pool } from "./pool";
import { env } from "@/config/env";
import { logger } from "@/infrastructure/logger/logger";

/**
 * Idempotent seed. Safe to run repeatedly — all inserts use ON CONFLICT
 * guards on stable natural keys. Produces a mix of restaurants, menus,
 * and a few test users covering every role.
 */

const RESTAURANTS = [
  {
    slug: "bombay-biryani-house",
    name: "Bombay Biryani House",
    description: "Fragrant dum biryanis and kebabs, slow-cooked the traditional way.",
    cuisines: ["Indian", "Biryani", "Mughlai"],
    address: "12 Linking Road, Bandra West",
    city: "Mumbai",
    price: 2,
    veg: false,
    time: 32,
    cover:
      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=1200&auto=format&fit=crop",
    rating: 4.6,
    ratingCount: 842,
    menu: [
      { name: "Hyderabadi Chicken Biryani", cat: "Biryani", price: 349, veg: false },
      { name: "Lucknowi Mutton Biryani", cat: "Biryani", price: 499, veg: false },
      { name: "Paneer Tikka", cat: "Starters", price: 279, veg: true },
      { name: "Seekh Kebab", cat: "Starters", price: 329, veg: false },
      { name: "Butter Naan", cat: "Breads", price: 79, veg: true },
      { name: "Gulab Jamun (2 pcs)", cat: "Desserts", price: 99, veg: true },
    ],
  },
  {
    slug: "sakura-ramen-bar",
    name: "Sakura Ramen Bar",
    description: "Hand-pulled noodles in rich tonkotsu and shoyu broths.",
    cuisines: ["Japanese", "Noodles", "Asian"],
    address: "22 Church Street",
    city: "Bangalore",
    price: 3,
    veg: false,
    time: 28,
    cover:
      "https://images.unsplash.com/photo-1557872943-16a5ac26437e?w=1200&auto=format&fit=crop",
    rating: 4.7,
    ratingCount: 612,
    menu: [
      { name: "Tonkotsu Ramen", cat: "Ramen", price: 420, veg: false },
      { name: "Shoyu Ramen", cat: "Ramen", price: 380, veg: false },
      { name: "Veg Miso Ramen", cat: "Ramen", price: 350, veg: true },
      { name: "Chicken Gyoza (6 pcs)", cat: "Starters", price: 280, veg: false },
      { name: "Edamame", cat: "Starters", price: 180, veg: true },
    ],
  },
  {
    slug: "green-bowl-kitchen",
    name: "Green Bowl Kitchen",
    description: "Plant-forward bowls, grain salads, and cold-pressed juices.",
    cuisines: ["Healthy", "Salad", "Vegan"],
    address: "5 Park Street",
    city: "Kolkata",
    price: 2,
    veg: true,
    time: 22,
    cover:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200&auto=format&fit=crop",
    rating: 4.5,
    ratingCount: 304,
    menu: [
      { name: "Quinoa Buddha Bowl", cat: "Bowls", price: 320, veg: true },
      { name: "Mexican Burrito Bowl", cat: "Bowls", price: 340, veg: true },
      { name: "Avocado Toast", cat: "Snacks", price: 260, veg: true },
      { name: "Cold Pressed Green Juice", cat: "Beverages", price: 180, veg: true },
    ],
  },
  {
    slug: "little-italy-trattoria",
    name: "Little Italy Trattoria",
    description: "Wood-fired Neapolitan pizzas and house-made pastas.",
    cuisines: ["Italian", "Pizza", "Pasta"],
    address: "88 Khan Market",
    city: "Delhi",
    price: 3,
    veg: false,
    time: 35,
    cover:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&auto=format&fit=crop",
    rating: 4.4,
    ratingCount: 523,
    menu: [
      { name: "Margherita Pizza", cat: "Pizza", price: 440, veg: true },
      { name: "Pepperoni Pizza", cat: "Pizza", price: 560, veg: false },
      { name: "Penne Arrabbiata", cat: "Pasta", price: 380, veg: true },
      { name: "Spaghetti Carbonara", cat: "Pasta", price: 460, veg: false },
      { name: "Tiramisu", cat: "Desserts", price: 240, veg: true },
    ],
  },
  {
    slug: "taco-libre",
    name: "Taco Libre",
    description: "Street-style tacos, quesadillas, and smoky salsas.",
    cuisines: ["Mexican", "Tacos"],
    address: "101 HSR Layout",
    city: "Bangalore",
    price: 2,
    veg: false,
    time: 25,
    cover:
      "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=1200&auto=format&fit=crop",
    rating: 4.3,
    ratingCount: 217,
    menu: [
      { name: "Al Pastor Tacos (3 pcs)", cat: "Tacos", price: 320, veg: false },
      { name: "Veg Tacos (3 pcs)", cat: "Tacos", price: 280, veg: true },
      { name: "Chicken Quesadilla", cat: "Quesadillas", price: 340, veg: false },
      { name: "Nachos Supreme", cat: "Sides", price: 260, veg: true },
    ],
  },
  {
    slug: "burger-barn-co",
    name: "Burger Barn Co.",
    description: "Juicy smashburgers, crinkle-cut fries, and hand-spun shakes.",
    cuisines: ["American", "Burgers", "Fast Food"],
    address: "45 Koregaon Park",
    city: "Pune",
    price: 2,
    veg: false,
    time: 20,
    cover:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&auto=format&fit=crop",
    rating: 4.2,
    ratingCount: 438,
    menu: [
      { name: "Classic Smashburger", cat: "Burgers", price: 320, veg: false },
      { name: "Double Cheeseburger", cat: "Burgers", price: 420, veg: false },
      { name: "Veggie Burger", cat: "Burgers", price: 280, veg: true },
      { name: "Truffle Fries", cat: "Sides", price: 180, veg: true },
      { name: "Chocolate Shake", cat: "Shakes", price: 160, veg: true },
    ],
  },
];

async function seed() {
  const pwd = await bcrypt.hash("Password123!", env.BCRYPT_ROUNDS);

  // ---- users ----
  await pool.query(
    `INSERT INTO users (email, name, password_hash, role)
     VALUES
       ('admin@swift.local','Ava Admin',$1,'admin'),
       ('owner@swift.local','Omar Owner',$1,'restaurant_owner'),
       ('rider@swift.local','Ravi Rider',$1,'delivery_partner'),
       ('customer@swift.local','Cara Customer',$1,'customer')
     ON CONFLICT (email) DO NOTHING`,
    [pwd],
  );

  const ownerRow = await pool.query<{ id: string }>(
    "SELECT id FROM users WHERE email = 'owner@swift.local'",
  );
  const ownerId = ownerRow.rows[0]?.id;
  if (!ownerId) throw new Error("owner seed failed");

  // ---- restaurants ----
  for (const r of RESTAURANTS) {
    const inserted = await pool.query<{ id: string }>(
      `INSERT INTO restaurants
         (owner_id, name, slug, description, cuisines, address_line, city,
          price_level, veg_only, delivery_time_min, cover_image_url, rating, rating_count)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (slug) DO UPDATE SET
         description = EXCLUDED.description,
         cuisines = EXCLUDED.cuisines,
         cover_image_url = EXCLUDED.cover_image_url
       RETURNING id`,
      [
        ownerId,
        r.name,
        r.slug,
        r.description,
        r.cuisines,
        r.address,
        r.city,
        r.price,
        r.veg,
        r.time,
        r.cover,
        r.rating,
        r.ratingCount,
      ],
    );
    const restId = inserted.rows[0].id;

    // Remove only unreferenced menu items so existing orders are not broken.
    await pool.query(
      `DELETE FROM menu_items
       WHERE restaurant_id = $1
         AND id NOT IN (SELECT DISTINCT menu_item_id FROM order_items)`,
      [restId],
    );

    for (const m of r.menu) {
      const exists = await pool.query(
        "SELECT 1 FROM menu_items WHERE restaurant_id = $1 AND name = $2",
        [restId, m.name],
      );
      if (!exists.rows.length) {
        await pool.query(
          `INSERT INTO menu_items (restaurant_id, name, description, price_cents, category, is_veg)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [restId, m.name, null, m.price * 100, m.cat, m.veg],
        );
      }
    }
  }

  await pool.end();
  logger.info("seed complete — test users:");
  logger.info("  admin:     admin@swift.local / Password123!");
  logger.info("  owner:     owner@swift.local / Password123!");
  logger.info("  rider:     rider@swift.local / Password123!");
  logger.info("  customer:  customer@swift.local / Password123!");
}

seed().catch((e) => {
  logger.error("seed failed", { err: (e as Error).message });
  process.exit(1);
});
