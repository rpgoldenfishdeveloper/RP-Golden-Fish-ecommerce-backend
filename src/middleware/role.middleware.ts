
import type { Request, Response, NextFunction } from "express";

import type { AuthenticatedAdmin } from "./auth.middleware.js";

type AdminRole = AuthenticatedAdmin["role"];

// Restrict access to specified admin roles
export const authorizeRoles = (...allowedRoles: AdminRole[]) => {
  return (
    _req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const admin = res.locals.admin as
      | AuthenticatedAdmin
      | undefined;

    // Ensure authentication middleware ran first
    if (!admin) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    // Check whether admin has the required role
    if (!allowedRoles.includes(admin.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });
      return;
    }

    next();
  };
};

// Admin-only access
export const adminOnly = authorizeRoles("ADMIN");

// Access for both admin and moderator
export const adminAndModerator = authorizeRoles(
  "ADMIN",
  "MODERATOR"
);
