import type { Request, Response, NextFunction } from "express";
import { nanoid } from "nanoid";
import { Header } from "@/constants";

export function correlationId(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(Header.RequestId);
  const id = incoming && incoming.length < 128 ? incoming : nanoid(12);
  req.correlationId = id;
  res.locals.correlationId = id;
  res.setHeader(Header.RequestId, id);
  next();
}
