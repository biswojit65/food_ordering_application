import { z } from "zod";
import { validate } from "@/common/validate";
import { BadRequestError } from "@/common/errors";

const Schema = z.object({
  email: z.string().email(),
  age: z.coerce.number().int().min(0),
});

function run(source: "body" | "query" | "params", input: unknown) {
  const req = { body: input, query: input, params: input } as never as import("express").Request;
  const res = {} as import("express").Response;
  return new Promise<{
    err: unknown;
    parsed: unknown;
  }>((resolve) => {
    validate(Schema, source)(req, res, (err?: unknown) => {
      const parsed =
        source === "body"
          ? req.body
          : source === "query"
            ? req.query
            : req.params;
      resolve({ err, parsed });
    });
  });
}

describe("validate middleware", () => {
  it("passes a valid body through and writes back parsed data", async () => {
    const { err, parsed } = await run("body", { email: "a@b.com", age: "20" });
    expect(err).toBeUndefined();
    expect(parsed).toEqual({ email: "a@b.com", age: 20 });
  });

  it("calls next with BadRequestError on invalid input", async () => {
    const { err } = await run("body", { email: "nope", age: -1 });
    expect(err).toBeInstanceOf(BadRequestError);
    const be = err as BadRequestError;
    expect(be.status).toBe(400);
    expect(be.details).toEqual(
      expect.objectContaining({ email: expect.any(Array), age: expect.any(Array) }),
    );
  });

  it("parses query strings with coercion", async () => {
    const { err, parsed } = await run("query", { email: "q@x.io", age: "7" });
    expect(err).toBeUndefined();
    expect(parsed).toEqual({ email: "q@x.io", age: 7 });
  });
});
