
import type { Request, Response, NextFunction } from "express";

import {
  createFaqCategory,
  getAllFaqCategories,
  getPublicFaqCategories,
  getFaqCategoryById,
  getFaqCategoryBySlug,
  updateFaqCategory,
  reorderFaqCategories,
  deleteFaqCategory,
} from "../services/faq-category.service.js";

// --------------------------------------------------
// Create FAQ Category (Admin)
// --------------------------------------------------

export const createFaqCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const category = await createFaqCategory(
      req.body,
      adminId
    );

    return res.status(201).json({
      success: true,
      message: "FAQ category created successfully",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// Get All FAQ Categories (Admin)
// --------------------------------------------------

export const getAllFaqCategoriesController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await getAllFaqCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// Get Public FAQ Categories
// --------------------------------------------------

export const getPublicFaqCategoriesController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await getPublicFaqCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// Get FAQ Category By ID (Admin)
// --------------------------------------------------

export const getFaqCategoryByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const category = await getFaqCategoryById(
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
// Get FAQ Category By Slug (Public)
// --------------------------------------------------

export const getFaqCategoryBySlugController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const category = await getFaqCategoryBySlug(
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
// Update FAQ Category (Admin)
// --------------------------------------------------

export const updateFaqCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const category = await updateFaqCategory(
      req.params.id as string,
      req.body,
      adminId
    );

    return res.status(200).json({
      success: true,
      message: "FAQ category updated successfully",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// Reorder FAQ Categories (Admin)
// --------------------------------------------------

export const reorderFaqCategoriesController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await reorderFaqCategories(req.body);

    return res.status(200).json({
      success: true,
      message: "FAQ categories reordered successfully",
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// Delete FAQ Category (Admin)
// --------------------------------------------------

export const deleteFaqCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await deleteFaqCategory(req.params.id as string);

    return res.status(200).json({
      success: true,
      message: "FAQ category deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};
