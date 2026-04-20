import { cn, formatCurrency, formatRelative, prettyStatus } from "./utils";

describe("cn()", () => {
  it("merges classes with tailwind-merge precedence", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });

  it("drops falsy values", () => {
    expect(cn("a", null, undefined, false && "nope", "b")).toBe("a b");
  });

  it("accepts conditional object form", () => {
    expect(cn("base", { active: true, disabled: false })).toBe("base active");
  });
});

describe("formatCurrency()", () => {
  it("formats INR with no fractional digits", () => {
    // cents → rupees, 10000 cents = ₹100
    const out = formatCurrency(10_000);
    expect(out).toContain("100");
    expect(out).not.toContain(".00");
  });

  it("respects a custom currency code", () => {
    const usd = formatCurrency(99_99, "USD", "en-US");
    expect(usd).toContain("$");
  });

  it("handles zero", () => {
    expect(formatCurrency(0)).toMatch(/0/);
  });
});

describe("formatRelative()", () => {
  const base = new Date("2024-01-01T12:00:00Z").getTime();
  beforeAll(() => jest.spyOn(Date, "now").mockReturnValue(base));
  afterAll(() => jest.restoreAllMocks());

  it("returns 'just now' for sub-minute deltas", () => {
    expect(formatRelative(new Date(base - 20_000).toISOString())).toBe("just now");
  });

  it("returns Xm ago for minute granularity", () => {
    expect(formatRelative(new Date(base - 5 * 60_000).toISOString())).toBe("5m ago");
  });

  it("returns Xh ago for hour granularity", () => {
    expect(formatRelative(new Date(base - 3 * 3600_000).toISOString())).toBe("3h ago");
  });

  it("returns Xd ago for day granularity when < 7 days", () => {
    expect(formatRelative(new Date(base - 2 * 86400_000).toISOString())).toBe("2d ago");
  });

  it("falls back to locale date beyond a week", () => {
    const longAgo = new Date(base - 30 * 86400_000);
    expect(formatRelative(longAgo.toISOString())).not.toMatch(/ago|now/);
  });
});

describe("prettyStatus()", () => {
  it("converts snake_case to title case", () => {
    expect(prettyStatus("out_for_delivery")).toBe("Out For Delivery");
    expect(prettyStatus("delivered")).toBe("Delivered");
    expect(prettyStatus("pending")).toBe("Pending");
  });
});
