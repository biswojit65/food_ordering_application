export const Route = {
  home: "/",
  restaurants: "/restaurants",
  restaurant: (slug: string) => `/restaurants/${slug}`,
  cart: "/cart",
  checkout: "/checkout",
  orders: "/orders",
  order: (id: string) => `/orders/${id}`,
  login: "/login",
  register: "/register",
  profile: "/profile",
  notifications: "/notifications",
  admin: "/admin",
  owner: "/owner",
  rider: "/rider",
  oauthCallback: "/oauth/callback",
  loginNext: (next: string) => `/login?next=${encodeURIComponent(next)}`,
} as const;

/** Maps an authenticated user's role to their default landing page. */
export const roleHome: Record<string, string> = {
  admin: Route.admin,
  restaurant_owner: Route.owner,
  delivery_partner: Route.rider,
  customer: Route.home,
};
