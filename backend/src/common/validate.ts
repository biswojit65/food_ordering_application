import type { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { BadRequestError } from "@/common/errors";

type Source = "body" | "query" | "params";

export const validate =
  (schema: ZodSchema, source: Source = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const input = source === "body" ? req.body : source === "query" ? req.query : req.params;
    const result = schema.safeParse(input);
    if (!result.success) {
      return next(new BadRequestError("Validation failed", result.error.flatten().fieldErrors));
    }
    // Re-assign parsed (and possibly coerced) data back.
    if (source === "body") req.body = result.data;
    else if (source === "query") (req as unknown as { query: unknown }).query = result.data;
    else req.params = result.data as Request["params"];
    next();
  };
