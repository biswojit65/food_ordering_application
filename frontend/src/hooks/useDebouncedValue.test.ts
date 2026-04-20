import { act, renderHook } from "@testing-library/react";
import { useDebouncedValue } from "./useDebouncedValue";

describe("useDebouncedValue", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("emits the initial value immediately", () => {
    const { result } = renderHook(() => useDebouncedValue("foo", 300));
    expect(result.current).toBe("foo");
  });

  it("defers updates until the delay has passed", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 300), {
      initialProps: { v: "a" },
    });
    rerender({ v: "ab" });
    rerender({ v: "abc" });
    expect(result.current).toBe("a");

    act(() => {
      jest.advanceTimersByTime(299);
    });
    expect(result.current).toBe("a");

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe("abc");
  });

  it("resets the timer on each rerender (classic debounce)", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 300), {
      initialProps: { v: "a" },
    });
    rerender({ v: "b" });
    act(() => jest.advanceTimersByTime(200));
    rerender({ v: "c" });
    act(() => jest.advanceTimersByTime(200));
    // Still within the window after the last rerender, so not flushed yet
    expect(result.current).toBe("a");
    act(() => jest.advanceTimersByTime(100));
    expect(result.current).toBe("c");
  });
});
