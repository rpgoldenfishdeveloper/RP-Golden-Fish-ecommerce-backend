
import type { Request, Response, NextFunction } from "express";

import {
  createProduct,
  getAllProducts,
  getPublicProducts,
  getProductById,
  getProductBySlug,
  updateProduct,
  deleteProduct,
} from "../services/product.service.js";

// --------------------------------------------------
// Create Product (Admin)
// --------------------------------------------------

export const createProductController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;
    const images = req.images ?? [];

    const product = await createProduct(
      req.body,
      adminId,
      images
    );

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get All Products (Admin)
// --------------------------------------------------

export const getAllProductsController = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const products = await getAllProducts();

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get Public Products
// --------------------------------------------------

export const getPublicProductsController = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const products = await getPublicProducts();

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get Product By ID (Admin)
// --------------------------------------------------

export const getProductByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const product = await getProductById(
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get Product By Slug (Public)
// --------------------------------------------------

export const getProductBySlugController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const product = await getProductBySlug(
      String(req.params.slug)
    );

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Update Product (Admin)
// --------------------------------------------------

export const updateProductController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;
    const images = req.images ?? [];

    const product = await updateProduct(
      String(req.params.id),
      req.body,
      adminId,
      images
    );

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Delete Product (Admin)
// --------------------------------------------------

export const deleteProductController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const product = await deleteProduct(
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};
