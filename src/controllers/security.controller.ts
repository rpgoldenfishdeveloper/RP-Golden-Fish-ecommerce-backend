
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  changeOwnPassword,
} from "../services/security.service.js";

// Must match the cookie configuration in auth.controller.ts.
const REFRESH_TOKEN_COOKIE = "refreshToken";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/v1/auth",
});

// --------------------------------------------------
// Change Own Password
// --------------------------------------------------

export const changePasswordController = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;

    await changeOwnPassword(
      adminId,
      _req.body
    );

    // Clear the browser's existing refresh-token cookie.
    res.clearCookie(
      REFRESH_TOKEN_COOKIE,
      getCookieOptions()
    );

    res.status(200).json({
      success: true,
      message:
        "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    next(error);
  }
};
