
import type { Request, Response, NextFunction } from "express";

import {
  createBlogCategory,
  getAllBlogCategories,
  getPublicBlogCategories,
  getBlogCategoryById,
  getBlogCategoryBySlug,
  updateBlogCategory,
  reorderBlogCategories,
  deleteBlogCategory,
} from "../services/blog-category.service.js";

// --------------------------------------------------
// CREATE BLOG CATEGORY (ADMIN)
// --------------------------------------------------

export const createBlogCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const category = await createBlogCategory(
      req.body,
      adminId
    );

    return res.status(201).json({
      success: true,
      message: "Blog category created successfully.",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET ALL BLOG CATEGORIES (ADMIN)
// --------------------------------------------------

export const getAllBlogCategoriesController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await getAllBlogCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET PUBLIC BLOG CATEGORIES
// --------------------------------------------------

export const getPublicBlogCategoriesController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await getPublicBlogCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET BLOG CATEGORY BY ID (ADMIN)
// --------------------------------------------------

export const getBlogCategoryByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const category = await getBlogCategoryById(
      req.params.id as string
    );

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET BLOG CATEGORY BY SLUG (PUBLIC)
// --------------------------------------------------

export const getBlogCategoryBySlugController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const category = await getBlogCategoryBySlug(
      req.params.slug as string
    );

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// UPDATE BLOG CATEGORY (ADMIN)
// --------------------------------------------------

export const updateBlogCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const category = await updateBlogCategory(
      req.params.id as string,
      req.body,
      adminId
    );

    return res.status(200).json({
      success: true,
      message: "Blog category updated successfully.",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// REORDER BLOG CATEGORIES (ADMIN)
// --------------------------------------------------

export const reorderBlogCategoriesController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await reorderBlogCategories(req.body);

    return res.status(200).json({
      success: true,
      message: "Blog categories reordered successfully.",
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// DELETE BLOG CATEGORY (ADMIN)
// --------------------------------------------------

export const deleteBlogCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await deleteBlogCategory(req.params.id as string);

    return res.status(200).json({
      success: true,
      message: "Blog category deleted successfully.",
    });
  } catch (error) {
    return next(error);
  }
};
