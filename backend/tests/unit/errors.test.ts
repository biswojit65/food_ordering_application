import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
  UnprocessableError,
} from "@/common/errors";
import { ErrorCode } from "@/constants";

describe("AppError hierarchy", () => {
  it.each([
    [BadRequestError, 400, ErrorCode.BadRequest],
    [UnauthorizedError, 401, ErrorCode.Unauthorized],
    [ForbiddenError, 403, ErrorCode.Forbidden],
    [NotFoundError, 404, ErrorCode.NotFound],
    [ConflictError, 409, ErrorCode.Conflict],
    [UnprocessableError, 422, ErrorCode.Unprocessable],
    [TooManyRequestsError, 429, ErrorCode.RateLimited],
  ] as const)("%p carries status %i and code %s", (Ctor, status, code) => {
    const e = new Ctor("boom");
    expect(e).toBeInstanceOf(AppError);
    expect(e).toBeInstanceOf(Error);
    expect(e.status).toBe(status);
    expect(e.code).toBe(code);
    expect(e.message).toBe("boom");
    expect(e.isOperational).toBe(true);
  });

  it("preserves the prototype chain for instanceof checks after throw/catch", () => {
    try {
      throw new NotFoundError();
    } catch (e) {
      expect(e).toBeInstanceOf(NotFoundError);
      expect(e).toBeInstanceOf(AppError);
    }
  });

  it("attaches details when provided", () => {
    const e = new BadRequestError("validation", { field: "email" });
    expect(e.details).toEqual({ field: "email" });
  });
});
