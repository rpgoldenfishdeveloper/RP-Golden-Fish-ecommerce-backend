
import type { Request, Response } from "express";

import {
  loginAdmin,
  refreshAdminSession,
  logoutAdmin,
} from "../services/auth.service.js";

const REFRESH_TOKEN_COOKIE = "refreshToken";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/v1/auth",
});

// Admin login
export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
      return;
    }

    const result = await loginAdmin({
      email: email.trim().toLowerCase(),
      password,
    });

    const maxAge = Math.max(
      0,
      result.refreshTokenExpiresAt.getTime() - Date.now()
    );

    // Store refresh token in HTTP-only cookie
    res.cookie(
      REFRESH_TOKEN_COOKIE,
      result.refreshToken,
      {
        ...getCookieOptions(),
        maxAge,
      }
    );

    // Never expose refresh token in JSON
    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        admin: result.admin,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Login failed.";

    res.status(401).json({
      success: false,
      message,
    });
  }
};

// Refresh access token
export const refresh = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const currentRefreshToken =
      req.cookies?.[REFRESH_TOKEN_COOKIE];

    if (!currentRefreshToken) {
      res.status(401).json({
        success: false,
        message: "Refresh token is missing.",
      });
      return;
    }

    const result = await refreshAdminSession(
      currentRefreshToken
    );

    const maxAge = Math.max(
      0,
      result.refreshTokenExpiresAt.getTime() - Date.now()
    );

    // Replace old refresh cookie with new token
    res.cookie(
      REFRESH_TOKEN_COOKIE,
      result.refreshToken,
      {
        ...getCookieOptions(),
        maxAge,
      }
    );

    res.status(200).json({
      success: true,
      message: "Token refreshed successfully.",
      data: {
        admin: result.admin,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    res.clearCookie(
      REFRESH_TOKEN_COOKIE,
      getCookieOptions()
    );

    const message =
      error instanceof Error
        ? error.message
        : "Token refresh failed.";

    res.status(401).json({
      success: false,
      message,
    });
  }
};

// Admin logout
export const logout = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const refreshToken =
      req.cookies?.[REFRESH_TOKEN_COOKIE];

    if (refreshToken) {
      await logoutAdmin(refreshToken);
    }

    res.clearCookie(
      REFRESH_TOKEN_COOKIE,
      getCookieOptions()
    );

    res.status(200).json({
      success: true,
      message: "Logout successful.",
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Logout failed. Please try again.",
    });
  }
};
