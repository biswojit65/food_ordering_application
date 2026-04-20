import { Router } from "express";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { env } from "@/config/env";
import { ok } from "@/common/response";
import { asyncHandler } from "@/common/asyncHandler";
import { validate } from "@/common/validate";
import { authenticate } from "@/middleware/auth";
import { authLimiter } from "@/middleware/rateLimit";
import { UnauthorizedError } from "@/common/errors";
import { LoginDto, RefreshDto, RegisterDto, TotpEnableDto } from "./auth.dto";
import * as svc from "./auth.service";
import { signAccessToken, signRefreshToken } from "./token.service";

export const authRouter = Router();

/* ---------- Google OAuth strategy ---------- */
if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.OAUTH_CALLBACK_URL,
      },
      async (_a, _r, profile, done) => {
        try {
          const user = await svc.upsertOAuthUser({
            provider: "google",
            providerId: profile.id,
            email: profile.emails?.[0]?.value ?? "",
            name: profile.displayName || "Google User",
          });
          done(null, user);
        } catch (err) {
          done(err as Error);
        }
      },
    ),
  );
}

/* ---------- routes ---------- */
authRouter.post(
  "/register",
  authLimiter,
  validate(RegisterDto),
  asyncHandler(async (req, res) => {
    const out = await svc.register(req.body);
    return ok(res, out, 201);
  }),
);

authRouter.post(
  "/login",
  authLimiter,
  validate(LoginDto),
  asyncHandler(async (req, res) => {
    const out = await svc.login(req.body);
    return ok(res, out);
  }),
);

authRouter.post(
  "/refresh",
  authLimiter,
  validate(RefreshDto),
  asyncHandler(async (req, res) => {
    const out = await svc.refresh(req.body.refreshToken);
    return ok(res, out);
  }),
);

authRouter.post(
  "/logout",
  authenticate,
  asyncHandler(async (req, res) => {
    await svc.logoutAllSessions(req.user!.id);
    return ok(res, { success: true });
  }),
);

/* ---- 2FA ---- */
authRouter.post(
  "/2fa/setup",
  authenticate,
  asyncHandler(async (req, res) => {
    const out = await svc.beginTotpEnrollment(req.user!.id);
    return ok(res, { otpauthUrl: out.otpauthUrl, qrDataUrl: out.qrDataUrl });
  }),
);

authRouter.post(
  "/2fa/enable",
  authenticate,
  validate(TotpEnableDto),
  asyncHandler(async (req, res) => {
    await svc.confirmTotpEnrollment(req.user!.id, req.body.token);
    return ok(res, { enabled: true });
  }),
);

authRouter.post(
  "/2fa/disable",
  authenticate,
  asyncHandler(async (req, res) => {
    await svc.disableTotp(req.user!.id);
    return ok(res, { enabled: false });
  }),
);

/* ---- Google OAuth ---- */
authRouter.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"], session: false }),
);

authRouter.get(
  "/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/login?error=oauth" }),
  asyncHandler(async (req, res) => {
    const u = req.user as { id: string; email: string; role: string } | undefined;
    if (!u) throw new UnauthorizedError();
    const accessToken = signAccessToken({
      id: u.id,
      email: u.email,
      role: u.role as "customer",
    });
    const refreshToken = await signRefreshToken(u.id);
    const redirect = `/oauth/callback?access=${encodeURIComponent(accessToken)}&refresh=${encodeURIComponent(refreshToken)}`;
    res.redirect(redirect);
  }),
);
