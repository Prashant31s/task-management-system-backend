import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../lib/jwt.js";
import { HttpError } from "../utils/httpError.js";

export const authGuard = (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.header("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new HttpError(401, "Missing or invalid authorization header"));
  }

  const token = authHeader.replace("Bearer ", "").trim();

  try {
    const payload = verifyAccessToken(token);
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId)) {
      return next(new HttpError(401, "Invalid access token payload"));
    }
    req.user = { id: userId };
    return next();
  } catch {
    return next(new HttpError(401, "Invalid or expired access token"));
  }
};
