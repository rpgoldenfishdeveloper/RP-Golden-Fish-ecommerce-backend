
import { z } from "zod";

// --------------------------------------------------
// Shared Fields
// --------------------------------------------------

const faqCategoryNameSchema = z
  .string()
  .trim()
  .min(1, "Category name is required.")
  .max(150, "Category name cannot exceed 150 characters.");

const faqCategorySlugSchema = z
  .string()
  .trim()
  .min(1, "Category slug is required.")
  .max(180, "Category slug cannot exceed 180 characters.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers, and hyphens only."
  );

const faqCategoryDescriptionSchema = z
  .string()
  .trim()
  .max(5000, "Description cannot exceed 5000 characters.")
  .nullable()
  .optional();

const faqCategoryActiveSchema = z.boolean();

// --------------------------------------------------
// Create FAQ Category
// --------------------------------------------------

export const createFaqCategorySchema = z.object({
  body: z.object({
    name: faqCategoryNameSchema,
    slug: faqCategorySlugSchema,
    description: faqCategoryDescriptionSchema,
    isActive: faqCategoryActiveSchema.optional(),
  }),
});

// --------------------------------------------------
// Update FAQ Category
// --------------------------------------------------

export const updateFaqCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid FAQ category ID."),
  }),

  body: z
    .object({
      name: faqCategoryNameSchema.optional(),
      slug: faqCategorySlugSchema.optional(),
      description: faqCategoryDescriptionSchema,
      isActive: faqCategoryActiveSchema.optional(),
    })
    .refine(
      (data) => Object.values(data).some((value) => value !== undefined),
      {
        message: "At least one field must be provided for update.",
      }
    ),
});

// --------------------------------------------------
// FAQ Category ID
// --------------------------------------------------

export const faqCategoryIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid FAQ category ID."),
  }),
});

// --------------------------------------------------
// FAQ Category Slug
// --------------------------------------------------


const faqCategorySlugFieldSchema = z
  .string()
  .trim()
  .min(1, "Category slug is required.")
  .max(180, "Category slug cannot exceed 180 characters.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers, and hyphens only."
  );

// Use this in create and update schemas
// faqCategorySlugFieldSchema

// --------------------------------------------------
// FAQ Category Slug
// --------------------------------------------------

export const getFaqCategoryBySlugSchema = z.object({
  params: z.object({
    slug: faqCategorySlugFieldSchema,
  }),
});


// --------------------------------------------------
// Reorder FAQ Categories
// --------------------------------------------------

// The frontend sends IDs in the desired display order.
// The backend assigns sortOrder values: 0, 1, 2, 3...

export const reorderFaqCategoriesSchema = z.object({
  body: z
    .object({
      ids: z
        .array(z.string().uuid("Invalid FAQ category ID."))
        .min(1, "At least one category is required."),
    })
    .refine(
      (data) => new Set(data.ids).size === data.ids.length,
      {
        message: "Duplicate category IDs are not allowed.",
      }
    ),
});

// --------------------------------------------------
// TypeScript Types
// --------------------------------------------------

export type CreateFaqCategoryInput = z.infer<
  typeof createFaqCategorySchema
>["body"];

export type UpdateFaqCategoryInput = z.infer<
  typeof updateFaqCategorySchema
>["body"];

export type ReorderFaqCategoriesInput = z.infer<
  typeof reorderFaqCategoriesSchema
>["body"];
