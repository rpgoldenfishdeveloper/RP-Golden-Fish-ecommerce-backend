
import type { Request, Response, NextFunction } from "express";

import {
  createFaq,
  getAllFaqs,
  getPublicFaqs,
  getFaqsByCategoryId,
  getFaqById,
  updateFaq,
  reorderFaqs,
  deleteFaq,
} from "../services/faq.service.js";

// --------------------------------------------------
// CREATE FAQ
// --------------------------------------------------

export const createFaqController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const faq = await createFaq(req.body, adminId);

    return res.status(201).json({
      success: true,
      message: "FAQ created successfully",
      data: faq,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET ALL FAQS - ADMIN
// --------------------------------------------------

export const getAllFaqsController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const faqs = await getAllFaqs();

    return res.status(200).json({
      success: true,
      message: "FAQs fetched successfully",
      data: faqs,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET PUBLIC FAQS
// --------------------------------------------------

export const getPublicFaqsController = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const faqs = await getPublicFaqs();

    return res.status(200).json({
      success: true,
      message: "FAQs fetched successfully",
      data: faqs,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET FAQS BY CATEGORY ID
// --------------------------------------------------

export const getFaqsByCategoryIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const faqs = await getFaqsByCategoryId(
      req.params.categoryId as string
    );

    return res.status(200).json({
      success: true,
      message: "FAQs fetched successfully",
      data: faqs,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// GET FAQ BY ID
// --------------------------------------------------

export const getFaqByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const faq = await getFaqById(
      req.params.id as string
    );

    return res.status(200).json({
      success: true,
      message: "FAQ fetched successfully",
      data: faq,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// UPDATE FAQ
// --------------------------------------------------

export const updateFaqController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = res.locals.admin.id;

    const faq = await updateFaq(
      req.params.id as string,
      req.body,
      adminId
    );

    return res.status(200).json({
      success: true,
      message: "FAQ updated successfully",
      data: faq,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// REORDER FAQS
// --------------------------------------------------

export const reorderFaqsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const faqs = await reorderFaqs(req.body);

    return res.status(200).json({
      success: true,
      message: "FAQs reordered successfully",
      data: faqs,
    });
  } catch (error) {
    return next(error);
  }
};

// --------------------------------------------------
// DELETE FAQ
// --------------------------------------------------

export const deleteFaqController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await deleteFaq(req.params.id as string);

    return res.status(200).json({
      success: true,
      message: "FAQ deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};
