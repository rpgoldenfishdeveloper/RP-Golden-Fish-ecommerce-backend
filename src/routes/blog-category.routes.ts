
import { Router } from "express";

import { authenticateAdmin } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.middleware.js";

import {
  createBlogCategoryController,
  getAllBlogCategoriesController,
  getPublicBlogCategoriesController,
  getBlogCategoryByIdController,
  getBlogCategoryBySlugController,
  updateBlogCategoryController,
  reorderBlogCategoriesController,
  deleteBlogCategoryController,
} from "../controllers/blog-category.controller.js";

import {
  createBlogCategorySchema,
  updateBlogCategorySchema,
  blogCategoryIdSchema,
  getBlogCategoryBySlugSchema,
  reorderBlogCategoriesSchema,
} from "../validators/blog-category.validator.js";

const router = Router();

// --------------------------------------------------
// PUBLIC ROUTES
// --------------------------------------------------

// GET all active blog categories
router.get("/", getPublicBlogCategoriesController);

// GET active blog category by slug
router.get(
  "/slug/:slug",
  validateRequest(getBlogCategoryBySlugSchema),
  getBlogCategoryBySlugController
);

// --------------------------------------------------
// ADMIN AUTHENTICATION
// --------------------------------------------------

router.use(authenticateAdmin);

// --------------------------------------------------
// ADMIN ROUTES
// --------------------------------------------------

// GET all blog categories (including inactive)
router.get("/admin", getAllBlogCategoriesController);

// CREATE BLOG CATEGORY
router.post(
  "/",
  validateRequest(createBlogCategorySchema),
  createBlogCategoryController
);

// REORDER BLOG CATEGORIES
// Must be registered before parameterized routes.
router.patch(
  "/reorder",
  validateRequest(reorderBlogCategoriesSchema),
  reorderBlogCategoriesController
);

// GET BLOG CATEGORY BY ID
router.get(
  "/id/:id",
  validateRequest(blogCategoryIdSchema),
  getBlogCategoryByIdController
);

// UPDATE BLOG CATEGORY
router.patch(
  "/:id",
  validateRequest(blogCategoryIdSchema),
  validateRequest(updateBlogCategorySchema),
  updateBlogCategoryController
);

// DELETE BLOG CATEGORY
router.delete(
  "/:id",
  validateRequest(blogCategoryIdSchema),
  deleteBlogCategoryController
);

export default router;
