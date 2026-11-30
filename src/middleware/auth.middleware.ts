
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import prisma from "../config/database.js";

import {
  verifyAccessToken,
  TokenExpiredError,
  InvalidTokenError,
} from "../utils/jwt.js";

// Admin information attached to the response.
export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MODERATOR";
}

// Verify access token and authenticate admin.
export const authenticateAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authorization = req.headers.authorization;

    if (
      !authorization ||
      !authorization.startsWith("Bearer ")
    ) {
      res.status(401).json({
        success: false,
        message: "Access token is required.",
      });
      return;
    }

    const accessToken = authorization.split(" ")[1];

    if (!accessToken) {
      res.status(401).json({
        success: false,
        message: "Access token is required.",
      });
      return;
    }

    const payload = verifyAccessToken(accessToken);

    const admin = await prisma.adminUser.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        passwordChangedAt: true,
      },
    });

    if (!admin || !admin.isActive) {
      res.status(401).json({
        success: false,
        message: "Admin account is unavailable.",
      });
      return;
    }

    // Invalidate tokens issued before a password change.
    // Missing pwdv is treated as null for compatibility
    // with tokens issued before this feature was introduced.
    const tokenPasswordVersion = payload.pwdv ?? null;

    const currentPasswordVersion =
      admin.passwordChangedAt?.getTime() ?? null;

    if (
      tokenPasswordVersion !== currentPasswordVersion
    ) {
      res.status(401).json({
        success: false,
        message: "Your password has changed. Please log in again.",
        code: "PASSWORD_CHANGED",
      });
      return;
    }

    // Always use the current database role.
    res.locals.admin = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    } satisfies AuthenticatedAdmin;

    next();
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: "Access token has expired.",
        code: "ACCESS_TOKEN_EXPIRED",
      });
      return;
    }

    if (error instanceof InvalidTokenError) {
      res.status(401).json({
        success: false,
        message: "Invalid access token.",
      });
      return;
    }

    next(error);
  }
};
