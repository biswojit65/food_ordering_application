import { render, screen } from "@testing-library/react";
import { RestaurantCard } from "./RestaurantCard";
import type { Restaurant } from "@/services/types";

// next/link works fine in jsdom, but framer-motion tries touch events we don't
// care about — the default next/jest transforms keep this green.

const base: Restaurant = {
  id: "r-1",
  slug: "sakura-ramen",
  name: "Sakura Ramen",
  description: "Hand-pulled noodles",
  cuisines: ["Japanese", "Noodles"],
  addressLine: "22 Church St",
  city: "Bangalore",
  rating: 4.6,
  ratingCount: 128,
  priceLevel: 3,
  vegOnly: false,
  deliveryTimeMin: 28,
  coverImageUrl: "https://img.test/cover.jpg",
};

describe("<RestaurantCard />", () => {
  it("renders name, rating and metadata", () => {
    render(<RestaurantCard r={base} />);
    expect(screen.getByText("Sakura Ramen")).toBeInTheDocument();
    expect(screen.getByText("4.6")).toBeInTheDocument();
    expect(screen.getByText(/28 min/)).toBeInTheDocument();
  });

  it("links to the restaurant detail page", () => {
    render(<RestaurantCard r={base} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/restaurants/sakura-ramen");
  });

  it("shows a Pure Veg badge when vegOnly is true", () => {
    render(<RestaurantCard r={{ ...base, vegOnly: true }} />);
    expect(screen.getByText(/pure veg/i)).toBeInTheDocument();
  });

  it("renders no badge when vegOnly is false", () => {
    render(<RestaurantCard r={base} />);
    expect(screen.queryByText(/pure veg/i)).not.toBeInTheDocument();
  });

  it("renders ₹ symbols according to priceLevel", () => {
    render(<RestaurantCard r={base} />);
    expect(screen.getByText("₹₹₹")).toBeInTheDocument();
  });

  it("lists up to three cuisines", () => {
    render(<RestaurantCard r={{ ...base, cuisines: ["A", "B", "C", "D"] }} />);
    expect(screen.getByText(/A · B · C/)).toBeInTheDocument();
  });
});
