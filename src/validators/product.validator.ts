
import { z } from "zod";
import { ProductAvailability } from "../generated/prisma/browser.js";

// --------------------------------------------------
// Shared Fields
// --------------------------------------------------

const productFields = {
  name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(180, "Product name cannot exceed 180 characters"),

  slug: z
    .string()
    .trim()
    .min(1, "Product slug is required")
    .max(200, "Product slug cannot exceed 200 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain only lowercase letters, numbers, and hyphens"
    ),

  description: z
    .string()
    .trim()
    .min(1, "Product description is required"),

  videoUrl: z.preprocess(
    (value) => (value === "" ? null : value),
    z
      .string()
      .url("Please provide a valid video URL")
      .max(500, "Video URL cannot exceed 500 characters")
      .nullable()
      .optional()
  ),

  price: z.preprocess(
    (value) => {
      if (value === "" || value === null) return null;
      if (typeof value === "string") return Number(value);
      return value;
    },
    z
      .number()
      .finite("Invalid product price")
      .min(0, "Product price cannot be negative")
      .nullable()
      .optional()
  ),

  showPrice: z.preprocess(
    (value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    },
    z.boolean().optional()
  ),

availability: z.nativeEnum(ProductAvailability).optional(),

  categoryId: z
    .string()
    .uuid("Invalid category ID"),
};

// --------------------------------------------------
// Create Product
// --------------------------------------------------

export const createProductSchema = z.object({
  body: z.object(productFields),
});

// --------------------------------------------------
// Update Product
// --------------------------------------------------

export const updateProductSchema = z.object({
  body: z
    .object(productFields)
    .partial()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one field is required for update"
    ),
});

// --------------------------------------------------
// Product ID
// --------------------------------------------------

export const productIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
  }),
});

// --------------------------------------------------
// Product Slug
// --------------------------------------------------

export const productSlugSchema = z.object({
  params: z.object({
    slug: z
      .string()
      .min(1, "Product slug is required")
      .max(200, "Invalid product slug")
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid product slug format"),
  }),
});

// --------------------------------------------------
// Types
// --------------------------------------------------

export type CreateProductInput = z.infer<
  typeof createProductSchema
>["body"];

export type UpdateProductInput = z.infer<
  typeof updateProductSchema
>["body"];
