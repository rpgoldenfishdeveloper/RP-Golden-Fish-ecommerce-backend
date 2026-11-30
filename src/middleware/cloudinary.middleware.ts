
import type { Request, Response, NextFunction } from "express";
import fs from "node:fs/promises";

import cloudinary from "../config/cloudinary.js";

// --------------------------------------------------
// Types
// --------------------------------------------------

export interface CloudinaryImage {
  url: string;
  publicId: string;
}

// --------------------------------------------------
// Helper: Delete Temporary Local Files
// --------------------------------------------------

const cleanupLocalFiles = async (files: Express.Multer.File[]) => {
  await Promise.all(
    files.map(async (file) => {
      try {
        await fs.unlink(file.path);
      } catch (error) {
        console.error(
          "Failed to delete temporary image:",
          file.path,
          error
        );
      }
    })
  );
};

// --------------------------------------------------
// Helper: Delete Cloudinary Images
// --------------------------------------------------

const cleanupCloudinaryImages = async (
  images: CloudinaryImage[]
) => {
  await Promise.all(
    images.map(async (image) => {
      try {
        await cloudinary.uploader.destroy(image.publicId);
      } catch (error) {
        console.error(
          "Failed to clean up Cloudinary image:",
          image.publicId,
          error
        );
      }
    })
  );
};

// --------------------------------------------------
// Upload Single Image
// --------------------------------------------------

export function uploadToCloudinary(folder: string) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    if (!req.file) {
      next();
      return;
    }

    const localFilePath = req.file.path;
    let uploadError: unknown;

    try {
      const result = await cloudinary.uploader.upload(
        localFilePath,
        {
          folder,
          resource_type: "image",
          transformation: [
            {
              quality: "auto",
              fetch_format: "auto",
            },
          ],
        }
      );

      req.image = {
        url: result.secure_url,
        publicId: result.public_id,
      };
    } catch (error) {
      uploadError = error;
    } finally {
      await cleanupLocalFiles([req.file]);
    }

    if (uploadError) {
      next(uploadError);
      return;
    }

    next();
  };
}

// --------------------------------------------------
// Product: Upload Multiple Images
// --------------------------------------------------


export function uploadMultipleToCloudinary(folder: string) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    const files = Array.isArray(req.files) ? req.files : [];

    if (files.length === 0) {
      next();
      return;
    }

    const uploadedImages: CloudinaryImage[] = [];

    let uploadError: unknown;

    try {
      // Upload images sequentially so successful uploads
      // can be tracked and cleaned up if a later upload fails.
      for (const file of files) {
        const result = await cloudinary.uploader.upload(file.path, {
          folder,
          resource_type: "image",
          transformation: [
            {
              quality: "auto",
              fetch_format: "auto",
            },
          ],
        });

        uploadedImages.push({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }

      req.images = uploadedImages;
    } catch (error) {
      uploadError = error;

      // Remove already-uploaded images if another upload fails.
      await cleanupCloudinaryImages(uploadedImages);
    } finally {
      // Always remove all temporary local files.
      await cleanupLocalFiles(files);
    }

    if (uploadError) {
      next(uploadError);
      return;
    }

    next();
  };
}

