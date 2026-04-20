export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready_for_pickup"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cuisines: string[];
  addressLine: string;
  city: string;
  rating: number;
  ratingCount: number;
  priceLevel: number;
  vegOnly: boolean;
  deliveryTimeMin: number;
  coverImageUrl: string | null;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  category: string;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl: string | null;
}

export interface RestaurantDetail extends Restaurant {
  menu: MenuItem[];
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CartLine {
  id: string;
  name: string;
  priceCents: number;
  qty: number;
  lineTotalCents: number;
  imageUrl: string | null;
  isAvailable: boolean;
}

export interface Cart {
  restaurantId: string | null;
  items: CartLine[];
  subtotalCents: number;
  deliveryCents: number;
  taxCents: number;
  totalCents: number;
}

export interface Order {
  id: string;
  customerId: string;
  restaurantId: string;
  deliveryPartnerId: string | null;
  status: OrderStatus;
  subtotalCents: number;
  deliveryCents: number;
  taxCents: number;
  totalCents: number;
  paymentMethod: string;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  deliveryAddress: {
    line1: string;
    city: string;
    pincode: string;
    instructions?: string;
    lat?: number;
    lng?: number;
  };
  version: number;
  createdAt: string;
  updatedAt: string;
  items: Array<{ id: string; menuItemId: string; name: string; priceCents: number; qty: number }>;
}

export interface OrderDetail extends Order {
  history: Array<{ status: OrderStatus; actor_id: string | null; created_at: string }>;
  liveLocation: { lat: number; lng: number; at: string } | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  metadata: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}
