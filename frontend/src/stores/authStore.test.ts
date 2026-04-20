import { act } from "@testing-library/react";
import { useAuthStore } from "./authStore";

describe("authStore", () => {
  beforeEach(() => {
    localStorage.clear();
    act(() => {
      useAuthStore.setState({ user: null, hydrated: false });
    });
  });

  it("starts with no user and unhydrated", () => {
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().hydrated).toBe(false);
  });

  it("setUser stores the user", () => {
    act(() => {
      useAuthStore.getState().setUser({
        id: "u1",
        email: "u@x.io",
        name: "U",
        phone: null,
        role: "customer",
      });
    });
    expect(useAuthStore.getState().user?.id).toBe("u1");
  });

  it("setHydrated flips the flag", () => {
    act(() => useAuthStore.getState().setHydrated(true));
    expect(useAuthStore.getState().hydrated).toBe(true);
  });

  it("clear() wipes user and localStorage tokens", () => {
    localStorage.setItem("swift.access", "a");
    localStorage.setItem("swift.refresh", "r");
    act(() => {
      useAuthStore.getState().setUser({
        id: "u1",
        email: "u@x.io",
        name: "U",
        phone: null,
        role: "customer",
      });
      useAuthStore.getState().clear();
    });
    expect(useAuthStore.getState().user).toBeNull();
    expect(localStorage.getItem("swift.access")).toBeNull();
    expect(localStorage.getItem("swift.refresh")).toBeNull();
  });
});
