
import { Router } from "express";

import { authenticateAdmin } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.middleware.js";

import {
  createFaqCategoryController,
  getAllFaqCategoriesController,
  getPublicFaqCategoriesController,
  getFaqCategoryByIdController,
  getFaqCategoryBySlugController,
  updateFaqCategoryController,
  reorderFaqCategoriesController,
  deleteFaqCategoryController,
} from "../controllers/faq-category.controller.js";

import {
  createFaqCategorySchema,
  updateFaqCategorySchema,
  faqCategoryIdSchema,
  getFaqCategoryBySlugSchema,
  reorderFaqCategoriesSchema,
} from "../validators/faq-category.validator.js";

const router = Router();

// --------------------------------------------------
// PUBLIC ROUTES
// --------------------------------------------------

// GET all active FAQ categories with published FAQs
router.get("/", getPublicFaqCategoriesController);

// GET active FAQ category by slug
router.get(
  "/slug/:slug",
  validateRequest(getFaqCategoryBySlugSchema),
  getFaqCategoryBySlugController
);

// --------------------------------------------------
// ADMIN AUTHENTICATION
// --------------------------------------------------

router.use(authenticateAdmin);

// --------------------------------------------------
// ADMIN ROUTES
// --------------------------------------------------

// GET all FAQ categories (including inactive)
router.get("/admin", getAllFaqCategoriesController);

// CREATE FAQ CATEGORY
router.post(
  "/",
  validateRequest(createFaqCategorySchema),
  createFaqCategoryController
);

// REORDER FAQ CATEGORIES
// Must be registered before parameterized routes.
router.patch(
  "/reorder",
  validateRequest(reorderFaqCategoriesSchema),
  reorderFaqCategoriesController
);

// GET FAQ CATEGORY BY ID
router.get(
  "/id/:id",
  validateRequest(faqCategoryIdSchema),
  getFaqCategoryByIdController
);

// UPDATE FAQ CATEGORY
router.patch(
  "/:id",
  validateRequest(faqCategoryIdSchema),
  validateRequest(updateFaqCategorySchema),
  updateFaqCategoryController
);

// DELETE FAQ CATEGORY
router.delete(
  "/:id",
  validateRequest(faqCategoryIdSchema),
  deleteFaqCategoryController
);

export default router;
