
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

const UPLOAD_DIRECTORY = path.resolve("uploads/temp");

// Allowed image formats
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Maximum image size: 5 MB per image
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// Maximum images per product
export const MAX_PRODUCT_IMAGES = 10;

// Create upload directory if it doesn't exist
if (!fs.existsSync(UPLOAD_DIRECTORY)) {
  fs.mkdirSync(UPLOAD_DIRECTORY, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, UPLOAD_DIRECTORY);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${randomUUID()}${extension}`;

    callback(null, uniqueName);
  },
});

const fileFilter: multer.Options["fileFilter"] = (
  _req,
  file,
  callback
) => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    callback(
      new Error(
        "Invalid image format. Only JPG, PNG, and WEBP images are allowed."
      )
    );
    return;
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: MAX_PRODUCT_IMAGES,
  },
});

export default upload;
