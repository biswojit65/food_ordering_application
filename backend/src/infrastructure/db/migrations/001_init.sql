-- ============================================================================
-- SwiftEats — initial schema
-- Idempotent: safe to re-run. Uses IF NOT EXISTS guards and DO blocks for enums.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ---- enums ----
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('customer','restaurant_owner','delivery_partner','admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM (
    'pending','confirmed','preparing','ready_for_pickup',
    'out_for_delivery','delivered','cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending','paid','failed','refunded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---- users ----
CREATE TABLE IF NOT EXISTS users (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email              CITEXT NOT NULL UNIQUE,
  name               VARCHAR(160) NOT NULL,
  phone              VARCHAR(20),
  password_hash      VARCHAR(200),
  role               user_role NOT NULL DEFAULT 'customer',
  oauth_provider     VARCHAR(40),
  oauth_provider_id  VARCHAR(120),
  totp_secret        VARCHAR(120),
  totp_enabled       BOOLEAN NOT NULL DEFAULT false,
  is_active          BOOLEAN NOT NULL DEFAULT true,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (oauth_provider, oauth_provider_id)
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ---- restaurants ----
CREATE TABLE IF NOT EXISTS restaurants (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id            UUID REFERENCES users(id) ON DELETE SET NULL,
  name                VARCHAR(160) NOT NULL,
  slug                VARCHAR(180) NOT NULL UNIQUE,
  description         TEXT,
  cuisines            TEXT[] NOT NULL DEFAULT '{}',
  address_line        VARCHAR(240) NOT NULL,
  city                VARCHAR(80)  NOT NULL,
  rating              NUMERIC(3,2) NOT NULL DEFAULT 0,
  rating_count        INT NOT NULL DEFAULT 0,
  price_level         SMALLINT NOT NULL DEFAULT 2 CHECK (price_level BETWEEN 1 AND 4),
  veg_only            BOOLEAN  NOT NULL DEFAULT false,
  delivery_time_min   INT      NOT NULL DEFAULT 30,
  cover_image_url     TEXT,
  is_active           BOOLEAN  NOT NULL DEFAULT true,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_restaurants_city ON restaurants(city);
CREATE INDEX IF NOT EXISTS idx_restaurants_rating ON restaurants(rating DESC);
CREATE INDEX IF NOT EXISTS idx_restaurants_cuisines ON restaurants USING GIN (cuisines);
CREATE INDEX IF NOT EXISTS idx_restaurants_name_trgm ON restaurants USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_restaurants_desc_trgm ON restaurants USING GIN (description gin_trgm_ops);

-- ---- menu items ----
CREATE TABLE IF NOT EXISTS menu_items (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id  UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name           VARCHAR(200) NOT NULL,
  description    TEXT,
  price_cents    INT NOT NULL CHECK (price_cents > 0),
  category       VARCHAR(60) NOT NULL,
  is_veg         BOOLEAN NOT NULL DEFAULT false,
  is_available   BOOLEAN NOT NULL DEFAULT true,
  image_url      TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(restaurant_id, category);

-- ---- orders ----
CREATE TABLE IF NOT EXISTS orders (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id         UUID NOT NULL REFERENCES users(id),
  restaurant_id       UUID NOT NULL REFERENCES restaurants(id),
  delivery_partner_id UUID REFERENCES users(id),
  status              order_status NOT NULL DEFAULT 'pending',
  subtotal_cents      INT NOT NULL,
  delivery_cents      INT NOT NULL,
  tax_cents           INT NOT NULL,
  total_cents         INT NOT NULL,
  payment_method      VARCHAR(20) NOT NULL,
  payment_status      payment_status NOT NULL DEFAULT 'pending',
  delivery_address    JSONB NOT NULL,
  version             INT NOT NULL DEFAULT 1,  -- optimistic concurrency
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_orders_customer_created ON orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_created ON orders(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_partner_created ON orders(delivery_partner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status) WHERE status NOT IN ('delivered','cancelled');

-- ---- order items (snapshot of price/name at time of order) ----
CREATE TABLE IF NOT EXISTS order_items (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id                UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id            UUID NOT NULL REFERENCES menu_items(id),
  name_snapshot           VARCHAR(200) NOT NULL,
  price_cents_snapshot    INT NOT NULL,
  qty                     INT NOT NULL CHECK (qty > 0)
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- ---- order status history ----
CREATE TABLE IF NOT EXISTS order_status_history (
  id         BIGSERIAL PRIMARY KEY,
  order_id   UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status     order_status NOT NULL,
  actor_id   UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_hist_order ON order_status_history(order_id, created_at);

-- ---- payments ----
CREATE TABLE IF NOT EXISTS payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  amount_cents    INT NOT NULL,
  method          VARCHAR(20) NOT NULL,
  status          payment_status NOT NULL,
  gateway_ref     VARCHAR(120),
  failure_reason  VARCHAR(240),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

-- ---- notifications ----
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(60) NOT NULL,
  title      VARCHAR(160) NOT NULL,
  body       TEXT NOT NULL,
  metadata   JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id) WHERE read_at IS NULL;

-- ---- schema meta ----
CREATE TABLE IF NOT EXISTS _migrations (
  id         VARCHAR(80) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
