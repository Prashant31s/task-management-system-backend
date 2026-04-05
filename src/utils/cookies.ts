import type { CookieOptions } from "express";
import { env } from "../config/env.js";

export const REFRESH_COOKIE_NAME = "refreshToken";

export const refreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax",
  maxAge: env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
  path: "/auth",
});
