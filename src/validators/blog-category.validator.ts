
import { z } from "zod";

// --------------------------------------------------
// Shared Fields
// --------------------------------------------------

const blogCategoryNameSchema = z
  .string()
  .trim()
  .min(1, "Category name is required.")
  .max(150, "Category name cannot exceed 150 characters.");

const blogCategoryNameBnSchema = z
  .string()
  .trim()
  .max(150, "Bangla category name cannot exceed 150 characters.")
  .nullable()
  .optional();

const blogCategorySlugSchema = z
  .string()
  .trim()
  .min(1, "Category slug is required.")
  .max(180, "Category slug cannot exceed 180 characters.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers, and hyphens only."
  );

const blogCategoryDescriptionSchema = z
  .string()
  .trim()
  .max(5000, "Description cannot exceed 5000 characters.")
  .nullable()
  .optional();

const blogCategoryActiveSchema = z.boolean();

// --------------------------------------------------
// Create Blog Category
// --------------------------------------------------

export const createBlogCategorySchema = z.object({
  body: z.object({
    name: blogCategoryNameSchema,
    nameBn: blogCategoryNameBnSchema,
    slug: blogCategorySlugSchema,
    description: blogCategoryDescriptionSchema,
    isActive: blogCategoryActiveSchema.optional(),
  }),
});

// --------------------------------------------------
// Update Blog Category
// --------------------------------------------------

export const updateBlogCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid blog category ID."),
  }),

  body: z
    .object({
      name: blogCategoryNameSchema.optional(),
      nameBn: blogCategoryNameBnSchema,
      slug: blogCategorySlugSchema.optional(),
      description: blogCategoryDescriptionSchema,
      isActive: blogCategoryActiveSchema.optional(),
    })
    .refine(
      (data) =>
        Object.values(data).some((value) => value !== undefined),
      {
        message: "At least one field must be provided for update.",
      }
    ),
});

// --------------------------------------------------
// Blog Category ID
// --------------------------------------------------

export const blogCategoryIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid blog category ID."),
  }),
});

// --------------------------------------------------
// Blog Category Slug
// --------------------------------------------------

export const getBlogCategoryBySlugSchema = z.object({
  params: z.object({
    slug: blogCategorySlugSchema,
  }),
});

// --------------------------------------------------
// Reorder Blog Categories
// --------------------------------------------------

export const reorderBlogCategoriesSchema = z.object({
  body: z
    .object({
      ids: z
        .array(z.string().uuid("Invalid blog category ID."))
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

export type CreateBlogCategoryInput = z.infer<
  typeof createBlogCategorySchema
>["body"];

export type UpdateBlogCategoryInput = z.infer<
  typeof updateBlogCategorySchema
>["body"];

export type ReorderBlogCategoriesInput = z.infer<
  typeof reorderBlogCategoriesSchema
>["body"];
