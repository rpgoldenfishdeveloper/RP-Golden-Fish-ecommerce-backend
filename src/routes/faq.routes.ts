
import { Router } from "express";

import { authenticateAdmin } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.middleware.js";

import {
  createFaqController,
  getAllFaqsController,
  getPublicFaqsController,
  getFaqsByCategoryIdController,
  getFaqByIdController,
  updateFaqController,
  reorderFaqsController,
  deleteFaqController,
} from "../controllers/faq.controller.js";

import {
  createFaqSchema,
  updateFaqSchema,
  faqIdSchema,
  faqCategoryIdSchema,
  reorderFaqsSchema,
} from "../validators/faq.validator.js";

const router = Router();

// --------------------------------------------------
// PUBLIC ROUTES
// --------------------------------------------------

// GET all published FAQs from active categories
router.get("/", getPublicFaqsController);

// --------------------------------------------------
// ADMIN AUTHENTICATION
// --------------------------------------------------

router.use(authenticateAdmin);

// --------------------------------------------------
// ADMIN ROUTES
// --------------------------------------------------

// GET all FAQs
router.get("/admin", getAllFaqsController);

// CREATE FAQ
router.post(
  "/",
  validateRequest(createFaqSchema),
  createFaqController
);

// REORDER FAQs
// Must be registered before parameterized routes.
router.patch(
  "/reorder",
  validateRequest(reorderFaqsSchema),
  reorderFaqsController
);

// GET FAQs BY CATEGORY ID
router.get(
  "/category/:categoryId",
  validateRequest(faqCategoryIdSchema),
  getFaqsByCategoryIdController
);

// GET FAQ BY ID
router.get(
  "/id/:id",
  validateRequest(faqIdSchema),
  getFaqByIdController
);

// UPDATE FAQ
router.patch(
  "/:id",
  validateRequest(faqIdSchema),
  validateRequest(updateFaqSchema),
  updateFaqController
);

// DELETE FAQ
router.delete(
  "/:id",
  validateRequest(faqIdSchema),
  deleteFaqController
);

export default router;
