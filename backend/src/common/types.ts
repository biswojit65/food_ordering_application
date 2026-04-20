import "express";

export type Role = "customer" | "restaurant_owner" | "delivery_partner" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
    correlationId?: string;
  }
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      correlationId?: string;
    }
  }
}
