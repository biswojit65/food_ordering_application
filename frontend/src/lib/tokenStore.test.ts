import { tokenStore } from "./tokenStore";
import { StorageKey } from "@/constants";

describe("tokenStore", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists access + refresh tokens", () => {
    tokenStore.set("a-token", "r-token");
    expect(localStorage.getItem(StorageKey.AccessToken)).toBe("a-token");
    expect(localStorage.getItem(StorageKey.RefreshToken)).toBe("r-token");
    expect(tokenStore.getAccess()).toBe("a-token");
    expect(tokenStore.getRefresh()).toBe("r-token");
  });

  it("setAccess updates only the access token", () => {
    tokenStore.set("a", "r");
    tokenStore.setAccess("a2");
    expect(tokenStore.getAccess()).toBe("a2");
    expect(tokenStore.getRefresh()).toBe("r");
  });

  it("clear() removes both tokens", () => {
    tokenStore.set("a", "r");
    tokenStore.clear();
    expect(tokenStore.getAccess()).toBeNull();
    expect(tokenStore.getRefresh()).toBeNull();
  });

  it("getters return null before any token is stored", () => {
    expect(tokenStore.getAccess()).toBeNull();
    expect(tokenStore.getRefresh()).toBeNull();
  });
});
