import "@testing-library/jest-dom";

/**
 * Global mocks shared by every component/hook test.
 * Next.js providers assume this API surface in the DOM.
 */

// matchMedia is consumed by next-themes
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }),
});

// IntersectionObserver is used by Framer Motion's `whileInView` / lazy components
class MockIntersectionObserver {
  observe = jest.fn();
  unobserve = jest.fn();
  disconnect = jest.fn();
  takeRecords = jest.fn(() => []);
  root = null;
  rootMargin = "";
  thresholds = [];
}
Object.defineProperty(window, "IntersectionObserver", {
  writable: true,
  value: MockIntersectionObserver,
});

// ResizeObserver used by Radix primitives
class MockResizeObserver {
  observe = jest.fn();
  unobserve = jest.fn();
  disconnect = jest.fn();
}
Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  value: MockResizeObserver,
});

// jsdom doesn't expose structuredClone on window — polyfill for consumers
// like React Query's optimistic updates.
if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== "function") {
  (globalThis as { structuredClone: (v: unknown) => unknown }).structuredClone = (v) =>
    JSON.parse(JSON.stringify(v));
}
