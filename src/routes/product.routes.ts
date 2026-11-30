
import { Router } from "express";

import {
  createProductController,
  getAllProductsController,
  getPublicProductsController,
  getProductByIdController,
  getProductBySlugController,
  updateProductController,
  deleteProductController,
} from "../controllers/Product.controller.js";

import { authenticateAdmin } from "../middleware/auth.middleware.js";

import upload from "../middleware/upload.middleware.js";

import {
  uploadMultipleToCloudinary,
} from "../middleware/cloudinary.middleware.js";

import { validateRequest } from "../middleware/validateRequest.middleware.js";

import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  productSlugSchema,
} from "../validators/product.validator.js";

const router = Router();

// --------------------------------------------------
// Public Routes
// --------------------------------------------------

// Get all available products.
router.get("/", getPublicProductsController);

// Get a single product by slug.
router.get(
  "/slug/:slug",
  validateRequest(productSlugSchema),
  getProductBySlugController
);

// --------------------------------------------------
// Admin Routes
// --------------------------------------------------

router.use(authenticateAdmin);

// Get all products for admin.
router.get("/admin", getAllProductsController);

// Get a product by ID.
router.get(
  "/admin/id/:id",
  validateRequest(productIdSchema),
  getProductByIdController
);

// Create product with multiple images.
router.post(
  "/",
  upload.array("images", 10),
  uploadMultipleToCloudinary("rp-golden-fish/products"),
  validateRequest(createProductSchema),
  createProductController
);

// Update product.
router.patch(
  "/:id",
  upload.array("images", 10),
  uploadMultipleToCloudinary("rp-golden-fish/products"),
  validateRequest(productIdSchema),
  validateRequest(updateProductSchema),
  updateProductController
);

// Delete product.
router.delete(
  "/:id",
  validateRequest(productIdSchema),
  deleteProductController
);

export default router;
