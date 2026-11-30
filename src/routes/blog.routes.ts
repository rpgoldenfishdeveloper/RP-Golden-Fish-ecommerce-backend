
import { Router } from "express";
import type { Request, Response, NextFunction } from "express";

import { authenticateAdmin } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.middleware.js";
import upload from "../middleware/upload.middleware.js";
import { uploadToCloudinary } from "../middleware/cloudinary.middleware.js";

import {
  createBlogPostController,
  getAdminBlogPostsController,
  getPublicBlogPostsController,
  getBlogPostByIdController,
  getPublicBlogPostBySlugController,
  updateBlogPostController,
  deleteBlogPostController,
} from "../controllers/blog.controller.js";

import {
  createBlogPostSchema,
  updateBlogPostSchema,
  blogPostIdSchema,
  blogPostSlugSchema,
  blogPostQuerySchema,
} from "../validators/blog.validator.js";

const router = Router();

// --------------------------------------------------
// ADMIN-ONLY ACCESS
// --------------------------------------------------

const requireBlogAdmin = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.locals.admin?.role !== "ADMIN") {
    res.status(403).json({
      success: false,
      message: "You do not have permission to manage blog posts",
    });
    return;
  }

  next();
};

// --------------------------------------------------
// PUBLIC ROUTES
// --------------------------------------------------

// GET /api/v1/blogs
router.get(
  "/",
  validateRequest(blogPostQuerySchema),
  getPublicBlogPostsController
);

// GET /api/v1/blogs/slug/:slug
router.get(
  "/slug/:slug",
  validateRequest(blogPostSlugSchema),
  getPublicBlogPostBySlugController
);

// --------------------------------------------------
// ADMIN ROUTES
// --------------------------------------------------

router.use(authenticateAdmin, requireBlogAdmin);

// GET /api/v1/blogs/admin
router.get(
  "/admin",
  validateRequest(blogPostQuerySchema),
  getAdminBlogPostsController
);

// GET /api/v1/blogs/id/:id
router.get(
  "/id/:id",
  validateRequest(blogPostIdSchema),
  getBlogPostByIdController
);

// POST /api/v1/blogs
router.post(
  "/",
  upload.single("image"),
  validateRequest(createBlogPostSchema),
  uploadToCloudinary("rp-golden-fish/blogs"),
  createBlogPostController
);

// PATCH /api/v1/blogs/:id
router.patch(
  "/:id",
  upload.single("image"),
  validateRequest(updateBlogPostSchema),
  uploadToCloudinary("rp-golden-fish/blogs"),
  updateBlogPostController
);

// DELETE /api/v1/blogs/:id
router.delete(
  "/:id",
  validateRequest(blogPostIdSchema),
  deleteBlogPostController
);

export default router;
