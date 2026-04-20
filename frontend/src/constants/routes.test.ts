import { Route, roleHome } from "./routes";

describe("Route", () => {
  it("builds a restaurant URL from slug", () => {
    expect(Route.restaurant("sushi-bar")).toBe("/restaurants/sushi-bar");
  });

  it("builds an order URL", () => {
    expect(Route.order("abc-123")).toBe("/orders/abc-123");
  });

  it("URL-encodes the `next` param for login redirects", () => {
    expect(Route.loginNext("/cart?promo=NEW")).toBe(
      "/login?next=%2Fcart%3Fpromo%3DNEW",
    );
  });
});

describe("roleHome", () => {
  it.each([
    ["admin", "/admin"],
    ["restaurant_owner", "/owner"],
    ["delivery_partner", "/rider"],
    ["customer", "/"],
  ])("routes %s to %s", (role, expected) => {
    expect(roleHome[role]).toBe(expected);
  });
});
