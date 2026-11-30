
import type { Request, Response, NextFunction } from "express";

import {
  createBlogPost,
  getAdminBlogPosts,
  getPublicBlogPosts,
  getBlogPostById,
  getPublicBlogPostBySlug,
  updateBlogPost,
  deleteBlogPost,
} from "../services/blog.service.js";

import type { CloudinaryImage } from "../middleware/cloudinary.middleware.js";

// --------------------------------------------------
// REQUEST TYPES
// --------------------------------------------------

type RequestWithImage = Request & {
  image?: CloudinaryImage;
};

// --------------------------------------------------
// CREATE BLOG POST (ADMIN)
// --------------------------------------------------

export const createBlogPostController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;
    const image = (req as RequestWithImage).image;

    const post = await createBlogPost(
      req.body,
      adminId,
      image
    );

    res.status(201).json({
      success: true,
      message: "Blog post created successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET ALL BLOG POSTS (ADMIN)
// --------------------------------------------------

export const getAdminBlogPostsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const posts = await getAdminBlogPosts(req.query as never);

    res.status(200).json({
      success: true,
      data: posts,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET PUBLIC BLOG POSTS
// --------------------------------------------------

export const getPublicBlogPostsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const posts = await getPublicBlogPosts(req.query as never);
    console.log("Public Blog Posts:", posts); // Debugging line

    res.status(200).json({
      success: true,
      data: posts,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET BLOG POST BY ID (ADMIN)
// --------------------------------------------------

export const getBlogPostByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const post = await getBlogPostById(
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET BLOG POST BY SLUG (PUBLIC)
// --------------------------------------------------

export const getPublicBlogPostBySlugController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const post = await getPublicBlogPostBySlug(
      String(req.params.slug)
    );

    res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE BLOG POST (ADMIN)
// --------------------------------------------------

export const updateBlogPostController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;
    const image = (req as RequestWithImage).image;

    const post = await updateBlogPost(
      String(req.params.id),
      req.body,
      adminId,
      image
    );

    res.status(200).json({
      success: true,
      message: "Blog post updated successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// DELETE BLOG POST (ADMIN)
// --------------------------------------------------

export const deleteBlogPostController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const post = await deleteBlogPost(
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      message: "Blog post deleted successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};
