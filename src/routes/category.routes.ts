
import { Router } from "express";

import { authenticateAdmin } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.middleware.js";
import upload from "../middleware/upload.middleware.js";
import { uploadToCloudinary } from "../middleware/cloudinary.middleware.js";

import {
  createCategoryController,
  getAllCategoriesController,
  getPublicCategoriesController,
  getCategoryByIdController,
  getCategoryBySlugController,
  updateCategoryController,
  deleteCategoryController,
  reorderCategoriesController,
} from "../controllers/category.controller.js";

import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdSchema,
  categorySlugSchema,
  reorderCategoriesSchema,
} from "../validators/category.validator.js";

const router = Router();

// PUBLIC ROUTE
router.get("/", getPublicCategoriesController);

// All routes below this point require admin authentication.
router.use(authenticateAdmin);

// ADMIN ROUTES
router.get("/admin", getAllCategoriesController);

// REORDER CATEGORIES
router.patch(
  "/reorder",
  validateRequest(reorderCategoriesSchema),
  reorderCategoriesController
);

// CREATE CATEGORY
router.post(
  "/",
  upload.single("image"),
  validateRequest(createCategorySchema),
  uploadToCloudinary("rp-golden-fish/categories"),
  createCategoryController
);

// GET CATEGORY BY ID
router.get(
  "/id/:id",
  validateRequest(categoryIdSchema),
  getCategoryByIdController
);

// GET CATEGORY BY SLUG
router.get(
  "/:slug",
  validateRequest(categorySlugSchema),
  getCategoryBySlugController
);

// UPDATE CATEGORY
router.patch(
  "/:id",
  upload.single("image"),
  validateRequest(categoryIdSchema),
  validateRequest(updateCategorySchema),
  uploadToCloudinary("rp-golden-fish/categories"),
  updateCategoryController
);

// DELETE CATEGORY
router.delete(
  "/:id",
  validateRequest(categoryIdSchema),
  deleteCategoryController
);

export default router;
