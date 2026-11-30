
import type { Request, Response, NextFunction } from "express";
import type { CloudinaryImage } from "../middleware/cloudinary.middleware.js";

type RequestWithImage = Request & {
  image?: CloudinaryImage;
};

export const uploadBlogContentImageController = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const image = (req as RequestWithImage).image;

    if (!image) {
      res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
      return;
    }

    res.status(201).json({
      success: true,
      message: "Image uploaded successfully",
      data: {
        url: image.url,
        publicId: image.publicId,
      },
    });
  } catch (error) {
    next(error);
  }
};
