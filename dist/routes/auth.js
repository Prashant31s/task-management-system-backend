import { Router } from "express";
import bcrypt from "bcrypt";
import { createHash, randomUUID } from "crypto";
import { AppDataSource } from "../db/data-source.js";
import { RefreshToken } from "../entities/RefreshToken.js";
import { User } from "../entities/User.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../lib/jwt.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { REFRESH_COOKIE_NAME, refreshCookieOptions } from "../utils/cookies.js";
import { HttpError } from "../utils/httpError.js";
import { loginSchema, registerSchema } from "../validators/authValidators.js";
import { env } from "../config/env.js";
const router = Router();
const userRepo = () => AppDataSource.getRepository(User);
const refreshRepo = () => AppDataSource.getRepository(RefreshToken);
const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const issueTokens = async (user) => {
    const accessToken = signAccessToken({ sub: String(user.id), email: user.email });
    const refreshTokenId = randomUUID();
    const refreshToken = signRefreshToken({ sub: String(user.id), jti: refreshTokenId });
    const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);
    await refreshRepo().save({
        id: refreshTokenId,
        tokenHash: hashToken(refreshToken),
        expiresAt,
        revokedAt: null,
        user,
    });
    return { accessToken, refreshToken };
};
router.post("/register", asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const existing = await userRepo().findOne({ where: { email: body.email.toLowerCase() } });
    if (existing) {
        throw new HttpError(409, "Email already registered");
    }
    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await userRepo().save({
        name: body.name,
        email: body.email.toLowerCase(),
        passwordHash,
    });
    const { accessToken, refreshToken } = await issueTokens(user);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
    return res.status(201).json({
        accessToken,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
    });
}));
router.post("/login", asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = await userRepo().findOne({ where: { email: body.email.toLowerCase() } });
    if (!user) {
        throw new HttpError(401, "Invalid credentials");
    }
    const validPassword = await bcrypt.compare(body.password, user.passwordHash);
    if (!validPassword) {
        throw new HttpError(401, "Invalid credentials");
    }
    const { accessToken, refreshToken } = await issueTokens(user);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
    return res.json({
        accessToken,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
    });
}));
router.post("/refresh", asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) {
        throw new HttpError(401, "Refresh token is missing");
    }
    let payload;
    try {
        payload = verifyRefreshToken(token);
    }
    catch {
        throw new HttpError(401, "Invalid refresh token");
    }
    const record = await refreshRepo().findOne({ where: { id: payload.jti }, relations: { user: true } });
    if (!record || String(record.user.id) !== payload.sub || record.revokedAt || record.expiresAt <= new Date()) {
        throw new HttpError(401, "Refresh token is invalid or expired");
    }
    if (record.tokenHash !== hashToken(token)) {
        throw new HttpError(401, "Refresh token mismatch");
    }
    record.revokedAt = new Date();
    await refreshRepo().save(record);
    const { accessToken, refreshToken } = await issueTokens(record.user);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
    return res.json({ accessToken });
}));
router.post("/logout", asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
        try {
            const payload = verifyRefreshToken(token);
            const existing = await refreshRepo().findOne({ where: { id: payload.jti } });
            if (existing && !existing.revokedAt) {
                existing.revokedAt = new Date();
                await refreshRepo().save(existing);
            }
        }
        catch {
            // Keep logout idempotent.
        }
    }
    res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions());
    return res.status(204).send();
}));
export default router;
