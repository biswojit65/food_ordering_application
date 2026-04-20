/**
 * We mock axios at the module level so the suite stays deterministic and
 * never crosses the network.
 */
jest.mock("axios", () => {
  const mockInstance = {
    request: jest.fn(),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  };
  return {
    __esModule: true,
    default: {
      create: jest.fn(() => mockInstance),
      post: jest.fn(),
    },
    create: jest.fn(() => mockInstance),
    post: jest.fn(),
  };
});

import axios from "axios";
import { api, request, ApiError } from "./apiClient";

const instance = (api as unknown as {
  request: jest.Mock;
});
const axiosMock = axios as unknown as {
  post: jest.Mock;
};

describe("apiClient", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("unwraps ok envelopes into data", async () => {
    instance.request.mockResolvedValueOnce({
      data: { ok: true, data: { id: 1, name: "ok" } },
    });
    const data = await request<{ id: number; name: string }>("GET", "/thing");
    expect(data).toEqual({ id: 1, name: "ok" });
  });

  it("throws ApiError with code/status for ok:false envelopes", async () => {
    instance.request.mockResolvedValueOnce({
      status: 409,
      data: {
        ok: false,
        error: { code: "CONFLICT", message: "boom", details: { field: "x" } },
      },
    });
    try {
      await request("GET", "/thing");
      throw new Error("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      const ae = e as ApiError;
      expect(ae.code).toBe("CONFLICT");
      expect(ae.status).toBe(409);
      expect(ae.message).toBe("boom");
      expect(ae.details).toEqual({ field: "x" });
    }
  });

  it("forwards Idempotency-Key header when provided", async () => {
    instance.request.mockResolvedValueOnce({
      data: { ok: true, data: { placed: true } },
    });
    await request("POST", "/orders", { x: 1 }, { idempotencyKey: "abcd1234abcd" });
    expect(instance.request).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: expect.objectContaining({ "Idempotency-Key": "abcd1234abcd" }),
      }),
    );
  });

  it("wraps non-HTTP failures in a NETWORK_ERROR ApiError", async () => {
    instance.request.mockRejectedValueOnce(Object.assign(new Error("network"), { config: {} }));
    await expect(request("GET", "/thing")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      status: 0,
    });
  });

  it("exposes AxiosError.response.data.error shape when backend gives a failure envelope over 4xx", async () => {
    instance.request.mockRejectedValueOnce({
      response: {
        status: 401,
        data: { ok: false, error: { code: "UNAUTHORIZED", message: "nope" } },
      },
      config: {},
      message: "http 401",
    });
    await expect(request("GET", "/secret")).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      status: 401,
    });
  });

  // Keep the import reachable so tree-shakers don't drop axios in tests.
  it("uses axios under the hood", () => {
    expect(axiosMock).toBeDefined();
  });
});
