
import { z } from "zod";

// --------------------------------------------------
// BLOG POST STATUS
// --------------------------------------------------

const blogPostStatusSchema = z.enum([
  "DRAFT",
  "PUBLISHED",
]);

// --------------------------------------------------
// REUSABLE FIELD VALIDATORS
// --------------------------------------------------

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().nullable();

// --------------------------------------------------
// BOOLEAN VALIDATOR
// Supports JSON boolean and multipart FormData strings
// --------------------------------------------------

const booleanField = z
  .union([
    z.boolean(),
    z.enum(["true", "false"]).transform(
      (value) => value === "true"
    ),
  ])
  .optional();

// --------------------------------------------------
// BLOG POST FIELDS
// --------------------------------------------------

const blogPostFields = {
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(250),

  titleBn: optionalText(250),

  // Optional because backend generates slug from title
  slug: z
    .string()
    .trim()
    .min(1, "Slug cannot be empty")
    .max(280)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain lowercase letters, numbers, and hyphens only"
    )
    .optional(),

  excerpt: optionalText(500),

  content: z
    .string()
    .trim()
    .min(1, "Content is required"),

  categoryId: z
    .string()
    .uuid("Invalid category ID"),

  author: z
    .string()
    .trim()
    .min(1, "Author cannot be empty")
    .max(150)
    .optional(),

  status: blogPostStatusSchema.optional(),

  isFeatured: booleanField,

  // Optional because backend can generate SEO defaults
  seoTitle: optionalText(250),

  seoDescription: optionalText(320),
};

// --------------------------------------------------
// CREATE BLOG POST
// --------------------------------------------------

export const createBlogPostSchema = z.object({
  body: z.object({
    ...blogPostFields,

    // Required fields
    title: blogPostFields.title,
    content: blogPostFields.content,
    categoryId: blogPostFields.categoryId,
  }),
});

// --------------------------------------------------
// UPDATE BLOG POST
// --------------------------------------------------

export const updateBlogPostSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid blog post ID"),
  }),

  body: z
    .object({
      title: blogPostFields.title.optional(),
      titleBn: blogPostFields.titleBn,
      slug: blogPostFields.slug,
      excerpt: blogPostFields.excerpt,
      content: blogPostFields.content.optional(),
      categoryId: blogPostFields.categoryId.optional(),
      author: blogPostFields.author,
      status: blogPostStatusSchema.optional(),
      isFeatured: booleanField,
      seoTitle: blogPostFields.seoTitle,
      seoDescription: blogPostFields.seoDescription,
    })
    .refine(
      (data) => Object.keys(data).length > 0,
      {
        message: "At least one field must be provided",
      }
    ),
});

// --------------------------------------------------
// BLOG POST ID
// --------------------------------------------------

export const blogPostIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid blog post ID"),
  }),
});

// --------------------------------------------------
// BLOG POST SLUG
// --------------------------------------------------

export const blogPostSlugSchema = z.object({
  params: z.object({
    slug: z.string().trim().min(1, "Slug is required").max(280),
  }),
});

// --------------------------------------------------
// BLOG POST QUERY
// Frontend handles filtering and pagination.
// --------------------------------------------------

export const blogPostQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),

    categoryId: z
      .string()
      .uuid()
      .optional(),

    status: blogPostStatusSchema.optional(),

    isFeatured: z
      .enum(["true", "false"])
      .optional(),

    sortBy: z
      .enum([
        "createdAt",
        "updatedAt",
        "publishedAt",
        "title",
      ])
      .default("createdAt"),

    sortOrder: z
      .enum(["asc", "desc"])
      .default("desc"),
  }),
});

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export type CreateBlogPostInput =
  z.infer<typeof createBlogPostSchema>["body"];

export type UpdateBlogPostInput =
  z.infer<typeof updateBlogPostSchema>["body"];

export type BlogPostQueryInput =
  z.infer<typeof blogPostQuerySchema>["query"];
