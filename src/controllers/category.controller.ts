
import type { Request, Response, NextFunction } from "express";

import {
  createCategory,
  getAllCategories,
  getPublicCategories,
  getCategoryById,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
  reorderCategories,
  CategoryServiceError,
} from "../services/category.service.js";

export const createCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    if (!req.image) {
      throw new CategoryServiceError("Category image is required", 400);
    }

    const category = await createCategory(
      req.body,
      adminId,
      req.image
    );

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllCategoriesController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await getAllCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

export const getPublicCategoriesController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await getPublicCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

export const getCategoryByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const category = await getCategoryById(req.params.id as string);

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

export const getCategoryBySlugController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const category = await getCategoryBySlug(req.params.slug as string);

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const category = await updateCategory(
      req.params.id as string,
      req.body,
      adminId,
      req.image
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await deleteCategory(req.params.id as string);

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};

export const reorderCategoriesController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const categories = await reorderCategories(
      req.body,
      adminId
    );

    return res.status(200).json({
      success: true,
      message: "Categories reordered successfully",
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};
