
import prisma from "../config/database.js";
import { Prisma, BlogPostStatus } from "../generated/prisma/client.js";

import type {
  CreateBlogPostInput,
  UpdateBlogPostInput,
  BlogPostQueryInput,
} from "../validators/blog.validator.js";

import type { CloudinaryImage } from "../middleware/cloudinary.middleware.js";

// --------------------------------------------------
// SERVICE ERROR
// --------------------------------------------------

export class BlogPostServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "BlogPostServiceError";
    this.statusCode = statusCode;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type CoverImage = CloudinaryImage;

// --------------------------------------------------
// CLOUDINARY HELPERS
// --------------------------------------------------

/**
 * Delete a newly uploaded cover image when a database
 * operation fails.
 */
const cleanupNewImage = async (
  image?: CoverImage,
): Promise<void> => {
  if (!image?.publicId) return;

  try {
    const { default: cloudinary } = await import(
      "../config/cloudinary.js"
    );

    await cloudinary.uploader.destroy(image.publicId);
  } catch (error) {
    console.error(
      "Failed to clean up new blog cover image:",
      image.publicId,
      error,
    );
  }
};

/**
 * Delete an existing cover image after a successful
 * database operation.
 */
const deleteCloudinaryImage = async (
  publicId: string | null,
): Promise<void> => {
  if (!publicId) return;

  try {
    const { default: cloudinary } = await import(
      "../config/cloudinary.js"
    );

    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error(
      "Failed to delete blog cover image from Cloudinary:",
      publicId,
      error,
    );
  }
};

/**
 * Extract the Cloudinary public ID from a stored
 * coverImage JSON object.
 */
const getCoverImagePublicId = (
  image: unknown,
): string | null => {
  if (
    typeof image !== "object" ||
    image === null ||
    !("publicId" in image)
  ) {
    return null;
  }

  const publicId = image.publicId;

  return typeof publicId === "string" && publicId.trim()
    ? publicId
    : null;
};

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

const generateSlug = (value: string): string => {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const generateSeoTitle = (title: string): string => {
  return title.trim().slice(0, 250);
};

const generateSeoDescription = (
  excerpt?: string | null,
  content?: string,
): string => {
  const source = excerpt?.trim() || content || "";

  return source
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
};

const normalizeCoverImage = (
  image: CoverImage | undefined,
): Prisma.InputJsonValue | undefined => {
  if (!image) return undefined;

  return {
    url: image.url,
    publicId: image.publicId,
  };
};

// --------------------------------------------------
// PRISMA ERROR HANDLER
// --------------------------------------------------

const handlePrismaError = (error: unknown): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        throw new BlogPostServiceError(
          "A blog post with this slug already exists.",
          409,
        );

      case "P2003":
        throw new BlogPostServiceError(
          "The selected category or admin does not exist.",
          400,
        );

      case "P2025":
        throw new BlogPostServiceError(
          "Blog post not found.",
          404,
        );

      case "P2034":
        throw new BlogPostServiceError(
          "The blog post was modified by another request. Please try again.",
          409,
        );

      default:
        throw error;
    }
  }

  throw error;
};

// --------------------------------------------------
// CREATE BLOG POST
// --------------------------------------------------

export const createBlogPost = async (
  data: CreateBlogPostInput,
  adminId: string,
  coverImage?: CoverImage,
) => {
  try {
    const category = await prisma.blogCategory.findUnique({
      where: {
        id: data.categoryId,
      },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!category || !category.isActive) {
      throw new BlogPostServiceError(
        "Selected blog category does not exist or is inactive.",
        400,
      );
    }

    const slug = data.slug || generateSlug(data.title);

    if (!slug) {
      throw new BlogPostServiceError(
        "Unable to generate a valid slug from the title.",
        400,
      );
    }

    const status = data.status ?? BlogPostStatus.DRAFT;

    const seoTitle =
      data.seoTitle?.trim() || generateSeoTitle(data.title);

    const seoDescription =
      data.seoDescription?.trim() ||
      generateSeoDescription(data.excerpt, data.content);

    return await prisma.blogPost.create({
      data: {
        title: data.title,
        titleBn: data.titleBn ?? null,
        slug,
        excerpt: data.excerpt ?? null,
        content: data.content,
        categoryId: data.categoryId,
        author: data.author ?? "RP Golden Fish",
        status,
        isFeatured: data.isFeatured ?? false,

        publishedAt:
          status === BlogPostStatus.PUBLISHED
            ? new Date()
            : null,

        seoTitle,
        seoDescription,
        coverImage: normalizeCoverImage(coverImage),

        createdBy: adminId,
      },
      include: {
        category: true,
        createdByAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  } catch (error) {
    // Remove uploaded image if creation fails.
    await cleanupNewImage(coverImage);

    if (error instanceof BlogPostServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};

// --------------------------------------------------
// GET ALL BLOG POSTS (ADMIN)
// Frontend handles pagination.
// --------------------------------------------------

export const getAdminBlogPosts = async (
  query: BlogPostQueryInput,
) => {
  const {
    search,
    categoryId,
    status,
    isFeatured,
    sortBy,
    sortOrder,
  } = query;

  const where: Prisma.BlogPostWhereInput = {
    ...(categoryId && { categoryId }),
    ...(status && { status }),

    ...(isFeatured !== undefined && {
      isFeatured: isFeatured === "true",
    }),

    ...(search && {
      OR: [
        {
          title: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          titleBn: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          slug: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          author: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    }),
  };

  const orderBy: Prisma.BlogPostOrderByWithRelationInput = {
    [sortBy]: sortOrder,
  };

  return prisma.blogPost.findMany({
    where,
    orderBy,
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      createdByAdmin: {
        select: {
          id: true,
          name: true,
        },
      },
      updatedByAdmin: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// GET PUBLIC BLOG POSTS
// --------------------------------------------------

export const getPublicBlogPosts = async (
  query: BlogPostQueryInput,
) => {
  const {
    search,
    categoryId,
    isFeatured,
    sortBy,
    sortOrder,
  } = query;

  const where: Prisma.BlogPostWhereInput = {
    status: BlogPostStatus.PUBLISHED,
    publishedAt: {
      lte: new Date(),
    },

    ...(categoryId && { categoryId }),

    ...(isFeatured !== undefined && {
      isFeatured: isFeatured === "true",
    }),

    ...(search && {
      OR: [
        {
          title: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          titleBn: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          excerpt: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    }),
  };

  const orderBy: Prisma.BlogPostOrderByWithRelationInput = {
    [sortBy]: sortOrder,
  };

  return prisma.blogPost.findMany({
    where,
    orderBy,
    select: {
      id: true,
      title: true,
      titleBn: true,
      slug: true,
      excerpt: true,
      coverImage: true,
      author: true,
      isFeatured: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,

      category: {
        select: {
          id: true,
          name: true,
          nameBn: true,
          slug: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// GET BLOG POST BY ID (ADMIN)
// --------------------------------------------------

export const getBlogPostById = async (id: string) => {
  const post = await prisma.blogPost.findUnique({
    where: {
      id,
    },
    include: {
      category: true,

      createdByAdmin: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      updatedByAdmin: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!post) {
    throw new BlogPostServiceError(
      "Blog post not found.",
      404,
    );
  }

  return post;
};

// --------------------------------------------------
// GET BLOG POST BY SLUG (PUBLIC)
// --------------------------------------------------

export const getPublicBlogPostBySlug = async (
  slug: string,
) => {
  const post = await prisma.blogPost.findFirst({
    where: {
      slug,
      status: BlogPostStatus.PUBLISHED,
      publishedAt: {
        lte: new Date(),
      },
    },
    select: {
      id: true,
      title: true,
      titleBn: true,
      slug: true,
      excerpt: true,
      content: true,
      coverImage: true,
      author: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,

      category: {
        select: {
          id: true,
          name: true,
          nameBn: true,
          slug: true,
        },
      },
    },
  });

  if (!post) {
    throw new BlogPostServiceError(
      "Blog post not found.",
      404,
    );
  }

  return post;
};

// --------------------------------------------------
// UPDATE BLOG POST
// --------------------------------------------------

export const updateBlogPost = async (
  id: string,
  data: UpdateBlogPostInput,
  adminId: string,
  coverImage?: CoverImage,
) => {
  try {
    const existing = await prisma.blogPost.findUnique({
      where: {
        id,
      },
    });

    if (!existing) {
      throw new BlogPostServiceError(
        "Blog post not found.",
        404,
      );
    }

    if (data.categoryId) {
      const category = await prisma.blogCategory.findUnique({
        where: {
          id: data.categoryId,
        },
        select: {
          id: true,
          isActive: true,
        },
      });

      if (!category || !category.isActive) {
        throw new BlogPostServiceError(
          "Selected blog category does not exist or is inactive.",
          400,
        );
      }
    }

    const nextTitle = data.title ?? existing.title;

    const nextExcerpt =
      data.excerpt !== undefined
        ? data.excerpt
        : existing.excerpt;

    const nextContent = data.content ?? existing.content;

    const nextStatus = data.status ?? existing.status;

    const seoTitle =
      data.seoTitle?.trim() ||
      (data.seoTitle === null
        ? generateSeoTitle(nextTitle)
        : existing.seoTitle || generateSeoTitle(nextTitle));

    const seoDescription =
      data.seoDescription?.trim() ||
      (data.seoDescription === null
        ? generateSeoDescription(nextExcerpt, nextContent)
        : existing.seoDescription ||
          generateSeoDescription(nextExcerpt, nextContent));

    // Preserve the original publication date when republishing.
    const publishedAt =
      nextStatus === BlogPostStatus.PUBLISHED
        ? existing.publishedAt ?? new Date()
        : existing.publishedAt;

    const oldImagePublicId = getCoverImagePublicId(
      existing.coverImage,
    );

    const updatedPost = await prisma.blogPost.update({
      where: {
        id,
      },
      data: {
        ...data,
        seoTitle,
        seoDescription,
        publishedAt,

        ...(coverImage && {
          coverImage: normalizeCoverImage(coverImage),
        }),

        updatedBy: adminId,
      },
      include: {
        category: true,

        createdByAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        updatedByAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Delete the old image only after a successful database update.
    if (
      coverImage?.publicId &&
      oldImagePublicId !== coverImage.publicId
    ) {
      await deleteCloudinaryImage(oldImagePublicId);
    }

    return updatedPost;
  } catch (error) {
    // Remove newly uploaded image if the update fails.
    await cleanupNewImage(coverImage);

    if (error instanceof BlogPostServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};

// --------------------------------------------------
// DELETE BLOG POST
// --------------------------------------------------

export const deleteBlogPost = async (id: string) => {
  try {
    const post = await prisma.blogPost.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        coverImage: true,
      },
    });

    if (!post) {
      throw new BlogPostServiceError(
        "Blog post not found.",
        404,
      );
    }

    // Delete the database record first.
    const deletedPost = await prisma.blogPost.delete({
      where: {
        id,
      },
    });

    // Delete the Cloudinary image after successful database deletion.
    const imagePublicId = getCoverImagePublicId(
      post.coverImage,
    );

    await deleteCloudinaryImage(imagePublicId);

    return deletedPost;
  } catch (error) {
    if (error instanceof BlogPostServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};
