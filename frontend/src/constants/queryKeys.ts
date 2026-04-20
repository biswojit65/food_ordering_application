/**
 * All React Query keys in one registry so invalidation stays in sync with fetches.
 * Using tuples (ReturnType inferred) gives us typed cache entries.
 */

export const QueryKey = {
  cart: () => ["cart"] as const,
  restaurants: {
    list: (filters: Record<string, unknown>) => ["restaurants", filters] as const,
    cuisines: () => ["restaurants", "cuisines"] as const,
    detail: (slugOrId: string | undefined) => ["restaurant", slugOrId] as const,
  },
  orders: {
    list: (opts: Record<string, unknown>) => ["orders", opts] as const,
    detail: (id: string | undefined) => ["order", id] as const,
  },
  notifications: () => ["notifications"] as const,
  admin: {
    metrics: () => ["admin", "metrics"] as const,
    recent: () => ["admin", "recent"] as const,
  },
} as const;
