export const Header = {
  RequestId: "x-request-id",
  Authorization: "authorization",
  IdempotencyKey: "idempotency-key",
} as const;

export const Cookie = {
  AccessToken: "access_token",
  RefreshToken: "refresh_token",
} as const;
