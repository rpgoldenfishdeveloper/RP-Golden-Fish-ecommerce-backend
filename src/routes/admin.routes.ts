
import { Router } from "express";

import {
  getCurrentAdmin,
} from "../controllers/admin.controller.js";
import {
  changePasswordController,
} from "../controllers/security.controller.js";

import {
  changePasswordSchema,
} from "../validators/user.validator.js";
import {
  createUserController,
  getAllUsersController,
  getUserByIdController,
  updateUserController,
  updateUserRoleController,
  updateUserStatusController,
  deleteUserController,
} from "../controllers/user.controller.js";

import {
  authenticateAdmin,
} from "../middleware/auth.middleware.js";

import {
  adminOnly,
} from "../middleware/role.middleware.js";

import {
  validateRequest,
} from "../middleware/validateRequest.middleware.js";

import {
  createUserSchema,
  listUsersSchema,
  userIdSchema,
  updateUserSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from "../validators/user.validator.js";

const router = Router();

// All routes require authentication.
router.use(authenticateAdmin);

// --------------------------------------------------
// Current Admin
// --------------------------------------------------

router.get("/me", getCurrentAdmin);

// --------------------------------------------------
// User Management
// ADMIN ONLY
// --------------------------------------------------

router.use("/users", adminOnly);

// List users
router.get(
  "/users",
  validateRequest(listUsersSchema),
  getAllUsersController
);

// Create user
router.post(
  "/users",
  validateRequest(createUserSchema),
  createUserController
);

// Get user details
router.get(
  "/users/:id",
  validateRequest(userIdSchema),
  getUserByIdController
);

// Update user information
router.patch(
  "/users/:id",
  validateRequest(updateUserSchema),
  updateUserController
);
// Change own password — ADMIN and MODERATOR
router.patch(
  "/change-password",
  validateRequest(changePasswordSchema),
  changePasswordController
);
// Update user role
router.patch(
  "/users/:id/role",
  validateRequest(updateUserRoleSchema),
  updateUserRoleController
);

// Update user status
router.patch(
  "/users/:id/status",
  validateRequest(updateUserStatusSchema),
  updateUserStatusController
);

// Delete user
router.delete(
  "/users/:id",
  validateRequest(userIdSchema),
  deleteUserController
);

export default router;
