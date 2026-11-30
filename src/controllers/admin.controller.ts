
import type { Request, Response } from "express";

import type { AuthenticatedAdmin } from "../middleware/auth.middleware.js";

// Get currently authenticated admin
export const getCurrentAdmin = (
  _req: Request,
  res: Response
): void => {
  const admin = res.locals.admin as AuthenticatedAdmin;

  res.status(200).json({
    success: true,
    message: "Admin information retrieved successfully.",
    data: {
      admin,
    },
  });
};
