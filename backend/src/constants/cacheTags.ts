/**
 * Every cache tag the app uses. Tag-based invalidation is only correct if
 * producers and invalidators agree on the string — so we share it here.
 */

export const CacheTag = {
  RestaurantsList: "restaurants:list",
  RestaurantsDetail: "restaurants:detail",
  RestaurantsCuisines: "restaurants:cuisines",
  restaurant: (id: string) => `restaurant:${id}`,
} as const;

export const CacheKey = {
  restaurantsList: (hash: string) => `restaurants:list:${hash}`,
  restaurantDetail: (slugOrId: string) => `restaurants:detail:${slugOrId}`,
  restaurantCuisines: "restaurants:cuisines",
} as const;
