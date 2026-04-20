import crypto from "crypto";
import { cached, invalidateTag } from "@/infrastructure/cache/cache";
import { NotFoundError } from "@/common/errors";
import * as repo from "./restaurant.repository";
import * as menu from "@/modules/menu/menu.repository";
import type { ListRestaurantsInput } from "./restaurant.dto";
import { CacheKey, CacheTag, Ttl } from "@/constants";

const UUID_LENGTH = 36;

function hashQuery(q: ListRestaurantsInput): string {
  return crypto.createHash("sha1").update(JSON.stringify(q)).digest("hex").slice(0, 12);
}

function publicRestaurant(r: repo.RestaurantRow) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    cuisines: r.cuisines,
    addressLine: r.address_line,
    city: r.city,
    rating: Number(r.rating),
    ratingCount: r.rating_count,
    priceLevel: r.price_level,
    vegOnly: r.veg_only,
    deliveryTimeMin: r.delivery_time_min,
    coverImageUrl: r.cover_image_url,
  };
}

export async function list(input: ListRestaurantsInput) {
  return cached(
    CacheKey.restaurantsList(hashQuery(input)),
    Ttl.cacheListDefault,
    async () => {
      const { items, total } = await repo.listRestaurants(input);
      return {
        items: items.map(publicRestaurant),
        page: input.page,
        pageSize: input.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
      };
    },
    [CacheTag.RestaurantsList],
  );
}

export async function detail(slugOrId: string) {
  return cached(
    CacheKey.restaurantDetail(slugOrId),
    Ttl.cacheDetailDefault,
    async () => {
      const r =
        (await repo.findBySlug(slugOrId)) ??
        (slugOrId.length === UUID_LENGTH ? await repo.findById(slugOrId) : null);
      if (!r) throw new NotFoundError("Restaurant not found");
      const menuItems = await menu.listByRestaurant(r.id, true);
      return {
        ...publicRestaurant(r),
        menu: menuItems.map((m) => ({
          id: m.id,
          name: m.name,
          description: m.description,
          priceCents: m.price_cents,
          category: m.category,
          isVeg: m.is_veg,
          isAvailable: m.is_available,
          imageUrl: m.image_url,
        })),
      };
    },
    [CacheTag.RestaurantsDetail, CacheTag.restaurant(slugOrId)],
  );
}

export async function cuisines() {
  return cached(
    CacheKey.restaurantCuisines,
    Ttl.cacheFacetDefault,
    () => repo.listCuisines(),
    [CacheTag.RestaurantsCuisines],
  );
}

export async function invalidateRestaurant(id: string, slug?: string) {
  // Invalidate both the coarse tags (list + detail) and any restaurant-specific
  // tag. Detail entries are tagged by both id and slug, so we fan out across both.
  await Promise.all([
    invalidateTag(CacheTag.RestaurantsList),
    invalidateTag(CacheTag.RestaurantsDetail),
    invalidateTag(CacheTag.restaurant(id)),
    slug ? invalidateTag(CacheTag.restaurant(slug)) : Promise.resolve(0),
  ]);
}
