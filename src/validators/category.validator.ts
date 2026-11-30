
import { z } from "zod";

const optionalBoolean = z.preprocess(
  (value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  },
  z.boolean().optional()
);

const nullableParentId = z.preprocess(
  (value) => {
    if (value === "") return null;
    return value;
  },
  z.string().uuid("Invalid parent category ID").nullable().optional()
);

const optionalSortOrder = z.preprocess(
  (value) => {
    if (value === "" || value === undefined || value === null) {
      return undefined;
    }

    if (typeof value === "string") {
      return Number(value);
    }

    return value;
  },
  z.number()
    .int("Sort order must be an integer")
    .min(0, "Sort order cannot be negative")
    .optional()
);

const categoryFields = {
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(150, "Category name cannot exceed 150 characters"),

  slug: z
    .string()
    .trim()
    .min(1, "Category slug is required")
    .max(180, "Category slug cannot exceed 180 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain only lowercase letters, numbers, and hyphens"
    ),

  description: z
    .string()
    .trim()
    .min(1, "Description is required"),

  parentId: nullableParentId,

  sortOrder: optionalSortOrder,

  isActive: optionalBoolean,
};

export const createCategorySchema = z.object({
  body: z.object(categoryFields),
});

export const updateCategorySchema = z.object({
  body: z
    .object(categoryFields)
    .partial()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one field is required for update"
    ),
});

export const categoryIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID"),
  }),
});

export const categorySlugSchema = z.object({
  params: z.object({
    slug: z
      .string()
      .min(1, "Category slug is required")
      .max(180, "Invalid category slug")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Invalid category slug format"
      ),
  }),
});

export const reorderCategoriesSchema = z.object({
  body: z.object({
    parentId: nullableParentId,
    ids: z
      .array(z.string().uuid("Invalid category ID"))
      .min(1, "At least one category ID is required")
      .refine(
        (ids) => new Set(ids).size === ids.length,
        "Duplicate category IDs are not allowed"
      ),
  }),
});

export type CreateCategoryInput = z.infer<
  typeof createCategorySchema
>["body"];

export type UpdateCategoryInput = z.infer<
  typeof updateCategorySchema
>["body"];

export type ReorderCategoriesInput = z.infer<
  typeof reorderCategoriesSchema
>["body"];
