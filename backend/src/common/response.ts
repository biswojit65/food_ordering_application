import type { Response } from "express";

export type ApiSuccess<T> = {
  ok: true;
  data: T;
  meta?: Record<string, unknown>;
  requestId?: string;
};

export type ApiFailure = {
  ok: false;
  error: { code: string; message: string; details?: unknown };
  requestId?: string;
};

export function ok<T>(res: Response, data: T, status = 200, meta?: Record<string, unknown>) {
  const body: ApiSuccess<T> = {
    ok: true,
    data,
    meta,
    requestId: res.locals.correlationId,
  };
  return res.status(status).json(body);
}

export function fail(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  const body: ApiFailure = {
    ok: false,
    error: { code, message, details },
    requestId: res.locals.correlationId,
  };
  return res.status(status).json(body);
}
