
import { Router } from "express";

import { authenticateAdmin } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";
import upload from "../middleware/upload.middleware.js";
import { uploadToCloudinary } from "../middleware/cloudinary.middleware.js";

import {
  uploadBlogContentImageController,
} from "../controllers/uploads.controller.js";

const router = Router();

router.post(
  "/blog-image",
  authenticateAdmin,
  adminOnly,
  upload.single("file"),
  uploadToCloudinary("rp-golden-fish/blog/content"),
  uploadBlogContentImageController
);

export default router;
