import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
export const signAccessToken = (payload) => {
    return jwt.sign(payload, env.jwtAccessSecret, { expiresIn: 15 * 60 });
};
export const signRefreshToken = (payload) => {
    return jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: env.refreshTokenTtlDays * 24 * 60 * 60 });
};
export const verifyAccessToken = (token) => {
    return jwt.verify(token, env.jwtAccessSecret);
};
export const verifyRefreshToken = (token) => {
    return jwt.verify(token, env.jwtRefreshSecret);
};
