/** API base paths used by services. One source of truth; services compose on top. */
export const ApiPath = {
  health: "/health",
  healthReady: "/health/ready",

  auth: {
    register: "/auth/register",
    login: "/auth/login",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    twoFaSetup: "/auth/2fa/setup",
    twoFaEnable: "/auth/2fa/enable",
    twoFaDisable: "/auth/2fa/disable",
    google: "/auth/google",
  },

  users: {
    me: "/users/me",
  },

  restaurants: {
    list: "/restaurants",
    cuisines: "/restaurants/cuisines",
    detail: (slugOrId: string) => `/restaurants/${slugOrId}`,
  },

  menu: {
    byRestaurant: (restaurantId: string) => `/menu/restaurant/${restaurantId}`,
    root: "/menu",
    item: (id: string) => `/menu/${id}`,
  },

  cart: {
    root: "/cart",
    items: "/cart/items",
    item: (itemId: string) => `/cart/items/${itemId}`,
  },

  orders: {
    root: "/orders",
    available: "/orders/available",
    one: (id: string) => `/orders/${id}`,
    status: (id: string) => `/orders/${id}/status`,
    cancel: (id: string) => `/orders/${id}/cancel`,
    claim: (id: string) => `/orders/${id}/claim`,
    location: (id: string) => `/orders/${id}/location`,
  },

  notifications: {
    list: "/notifications",
    markRead: (id: string) => `/notifications/${id}/read`,
    markAllRead: "/notifications/read-all",
  },

  admin: {
    metrics: "/admin/metrics",
    recentOrders: "/admin/orders/recent",
  },
} as const;

export const HeaderName = {
  Authorization: "Authorization",
  IdempotencyKey: "Idempotency-Key",
  RequestId: "X-Request-Id",
} as const;

export const ApiErrorCode = {
  Unauthorized: "UNAUTHORIZED",
  Forbidden: "FORBIDDEN",
  NotFound: "NOT_FOUND",
  BadRequest: "BAD_REQUEST",
  Conflict: "CONFLICT",
  RateLimited: "RATE_LIMITED",
  Network: "NETWORK_ERROR",
  Internal: "INTERNAL_ERROR",
} as const;
