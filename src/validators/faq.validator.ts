
import { z } from "zod";

// --------------------------------------------------
// Reusable Fields
// --------------------------------------------------

const faqIdFieldSchema = z
  .string()
  .uuid("Invalid FAQ ID");

const faqCategoryIdFieldSchema = z
  .string()
  .uuid("Invalid FAQ category ID");

const faqQuestionFieldSchema = z
  .string()
  .trim()
  .min(1, "Question is required")
  .max(500, "Question cannot exceed 500 characters");

const faqAnswerFieldSchema = z
  .string()
  .trim()
  .min(1, "Answer is required");

// --------------------------------------------------
// CREATE FAQ
// --------------------------------------------------

export const createFaqSchema = z.object({
  body: z.object({
    categoryId: faqCategoryIdFieldSchema,
    question: faqQuestionFieldSchema,
    answer: faqAnswerFieldSchema,
    isPublished: z.boolean().optional(),
  }),
});

// --------------------------------------------------
// UPDATE FAQ
// --------------------------------------------------

export const updateFaqSchema = z.object({
  body: z
    .object({
      categoryId: faqCategoryIdFieldSchema.optional(),
      question: faqQuestionFieldSchema.optional(),
      answer: faqAnswerFieldSchema.optional(),
      isPublished: z.boolean().optional(),
    })
    .refine(
      (data) => Object.keys(data).length > 0,
      {
        message: "At least one field must be provided",
      }
    ),
});

// --------------------------------------------------
// FAQ ID
// --------------------------------------------------

export const faqIdSchema = z.object({
  params: z.object({
    id: faqIdFieldSchema,
  }),
});

// --------------------------------------------------
// FAQ CATEGORY ID
// --------------------------------------------------

export const faqCategoryIdSchema = z.object({
  params: z.object({
    categoryId: faqCategoryIdFieldSchema,
  }),
});

// --------------------------------------------------
// REORDER FAQs WITHIN A CATEGORY
// --------------------------------------------------

export const reorderFaqsSchema = z.object({
  body: z.object({
    categoryId: faqCategoryIdFieldSchema,
    ids: z
      .array(faqIdFieldSchema)
      .min(1, "At least one FAQ ID is required")
      .refine(
        (ids) => new Set(ids).size === ids.length,
        {
          message: "Duplicate FAQ IDs are not allowed",
        }
      ),
  }),
});

// --------------------------------------------------
// INFERRED TYPES
// --------------------------------------------------

export type CreateFaqInput = z.infer<
  typeof createFaqSchema
>["body"];

export type UpdateFaqInput = z.infer<
  typeof updateFaqSchema
>["body"];

export type ReorderFaqsInput = z.infer<
  typeof reorderFaqsSchema
>["body"];
