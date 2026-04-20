jest.mock("@/services/cart.service", () => ({
  CartService: {
    get: jest.fn(),
    add: jest.fn(),
    update: jest.fn(),
    clear: jest.fn(),
  },
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    user: { id: "u-1", role: "customer" },
  }),
}));

jest.mock("sonner", () => ({
  toast: { error: jest.fn(), success: jest.fn(), info: jest.fn() },
}));

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor, act } from "@testing-library/react";
import { CartService } from "@/services/cart.service";
import { useAddToCart, useCart } from "./useCart";
import { QueryKey } from "@/constants";
import type { ReactNode } from "react";

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { wrapper, qc };
}

const EMPTY_CART = {
  restaurantId: null,
  items: [],
  subtotalCents: 0,
  deliveryCents: 0,
  taxCents: 0,
  totalCents: 0,
};

describe("useCart / useAddToCart", () => {
  beforeEach(() => {
    (CartService.get as jest.Mock).mockResolvedValue(EMPTY_CART);
    (CartService.add as jest.Mock).mockResolvedValue({
      ...EMPTY_CART,
      restaurantId: "r-1",
      items: [
        { id: "m-1", name: "Tacos", priceCents: 10000, qty: 2, lineTotalCents: 20000, imageUrl: null, isAvailable: true },
      ],
      subtotalCents: 20000,
      totalCents: 20000,
    });
  });

  it("loads an empty cart for a customer", async () => {
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCart(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(EMPTY_CART);
    expect(CartService.get).toHaveBeenCalledTimes(1);
  });

  it("useAddToCart optimistically mutates the cached cart", async () => {
    const { wrapper, qc } = makeWrapper();
    qc.setQueryData(QueryKey.cart(), {
      ...EMPTY_CART,
      restaurantId: "r-1",
      items: [
        { id: "m-1", name: "Tacos", priceCents: 10000, qty: 1, lineTotalCents: 10000, imageUrl: null, isAvailable: true },
      ],
      subtotalCents: 10000,
      totalCents: 10000,
    });

    const { result } = renderHook(() => useAddToCart(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ itemId: "m-1", qty: 1 });
    });

    const updated = qc.getQueryData(QueryKey.cart()) as { items: { qty: number }[] };
    expect(updated.items[0].qty).toBeGreaterThanOrEqual(2);
  });
});
