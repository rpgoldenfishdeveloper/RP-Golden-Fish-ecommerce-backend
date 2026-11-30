
import prisma from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";

import type {
  CreateBlogCategoryInput,
  UpdateBlogCategoryInput,
  ReorderBlogCategoriesInput,
} from "../validators/blog-category.validator.js";

// --------------------------------------------------
// SERVICE ERROR
// --------------------------------------------------

export class BlogCategoryServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "BlogCategoryServiceError";
    this.statusCode = statusCode;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// --------------------------------------------------
// PRISMA ERROR HANDLER
// --------------------------------------------------

const handlePrismaError = (error: unknown): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        throw new BlogCategoryServiceError(
          "A blog category with this slug or sort order already exists.",
          409
        );

      case "P2003":
        throw new BlogCategoryServiceError(
          "Cannot delete this blog category because it is being used by related records.",
          409
        );

      case "P2025":
        throw new BlogCategoryServiceError(
          "Blog category not found.",
          404
        );

      case "P2034":
        throw new BlogCategoryServiceError(
          "The blog category was modified by another request. Please try again.",
          409
        );

      default:
        throw error;
    }
  }

  throw error;
};

// --------------------------------------------------
// REORDER HELPER
// --------------------------------------------------

const assignBlogCategoryOrder = async (
  tx: Prisma.TransactionClient,
  ids: string[]
): Promise<void> => {
  if (ids.length === 0) return;

  const aggregate = await tx.blogCategory.aggregate({
    _max: {
      sortOrder: true,
    },
  });

  const currentMax = aggregate._max.sortOrder ?? -1;
  const temporaryStart = currentMax + ids.length + 1;

  // Phase 1: Move records to temporary unique positions.
  for (let index = 0; index < ids.length; index++) {
    await tx.blogCategory.update({
      where: {
        id: ids[index],
      },
      data: {
        sortOrder: temporaryStart + index,
      },
    });
  }

  // Phase 2: Assign final consecutive positions.
  for (let index = 0; index < ids.length; index++) {
    await tx.blogCategory.update({
      where: {
        id: ids[index],
      },
      data: {
        sortOrder: index,
      },
    });
  }
};

// --------------------------------------------------
// NORMALIZE BLOG CATEGORY ORDER
// --------------------------------------------------

const normalizeBlogCategoryOrder = async (
  tx: Prisma.TransactionClient
): Promise<void> => {
  const categories = await tx.blogCategory.findMany({
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
    },
  });

  await assignBlogCategoryOrder(
    tx,
    categories.map((category) => category.id)
  );
};

// --------------------------------------------------
// CREATE BLOG CATEGORY
// --------------------------------------------------

export const createBlogCategory = async (
  data: CreateBlogCategoryInput,
  adminId: string
) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const existingCategory = await tx.blogCategory.findUnique({
          where: {
            slug: data.slug,
          },
          select: {
            id: true,
          },
        });

        if (existingCategory) {
          throw new BlogCategoryServiceError(
            "A blog category with this slug already exists.",
            409
          );
        }

        const aggregate = await tx.blogCategory.aggregate({
          _max: {
            sortOrder: true,
          },
        });

        const nextSortOrder =
          (aggregate._max.sortOrder ?? -1) + 1;

        return tx.blogCategory.create({
          data: {
            name: data.name,
            nameBn: data.nameBn ?? null,
            slug: data.slug,
            description: data.description ?? null,
            isActive: data.isActive ?? true,
            sortOrder: nextSortOrder,
            createdBy: adminId,
          },
          include: {
            createdByAdmin: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof BlogCategoryServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};

// --------------------------------------------------
// GET ALL BLOG CATEGORIES (ADMIN)
// --------------------------------------------------

export const getAllBlogCategories = async () => {
  return prisma.blogCategory.findMany({
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
      { id: "asc" },
    ],
    include: {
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
};

// --------------------------------------------------
// GET PUBLIC BLOG CATEGORIES
// --------------------------------------------------

export const getPublicBlogCategories = async () => {
  return prisma.blogCategory.findMany({
    where: {
      isActive: true,
    },
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
      name: true,
      nameBn: true,
      slug: true,
      description: true,
      sortOrder: true,
    },
  });
};

// --------------------------------------------------
// GET BLOG CATEGORY BY ID (ADMIN)
// --------------------------------------------------

export const getBlogCategoryById = async (id: string) => {
  const category = await prisma.blogCategory.findUnique({
    where: {
      id,
    },
    include: {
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

  if (!category) {
    throw new BlogCategoryServiceError(
      "Blog category not found.",
      404
    );
  }

  return category;
};

// --------------------------------------------------
// GET BLOG CATEGORY BY SLUG (PUBLIC)
// --------------------------------------------------

export const getBlogCategoryBySlug = async (slug: string) => {
  const category = await prisma.blogCategory.findFirst({
    where: {
      slug,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      nameBn: true,
      slug: true,
      description: true,
      sortOrder: true,
    },
  });

  if (!category) {
    throw new BlogCategoryServiceError(
      "Blog category not found.",
      404
    );
  }

  return category;
};

// --------------------------------------------------
// UPDATE BLOG CATEGORY
// --------------------------------------------------

export const updateBlogCategory = async (
  id: string,
  data: UpdateBlogCategoryInput,
  adminId: string
) => {
  const existingCategory = await prisma.blogCategory.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
    },
  });

  if (!existingCategory) {
    throw new BlogCategoryServiceError(
      "Blog category not found.",
      404
    );
  }

  if (data.slug) {
    const duplicateSlug = await prisma.blogCategory.findFirst({
      where: {
        slug: data.slug,
        NOT: {
          id,
        },
      },
      select: {
        id: true,
      },
    });

    if (duplicateSlug) {
      throw new BlogCategoryServiceError(
        "A blog category with this slug already exists.",
        409
      );
    }
  }

  try {
    return await prisma.blogCategory.update({
      where: {
        id,
      },
      data: {
        ...data,
        updatedBy: adminId,
      },
      include: {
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
  } catch (error) {
    handlePrismaError(error);
  }
};

// --------------------------------------------------
// REORDER BLOG CATEGORIES
// --------------------------------------------------

export const reorderBlogCategories = async (
  data: ReorderBlogCategoriesInput
) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const existingCategories = await tx.blogCategory.findMany({
          select: {
            id: true,
          },
        });

        const existingIds = new Set(
          existingCategories.map((category) => category.id)
        );

        // Require the complete category list.
        if (
          data.ids.length !== existingCategories.length ||
          data.ids.some((id) => !existingIds.has(id))
        ) {
          throw new BlogCategoryServiceError(
            "The submitted category order is invalid. Refresh and try again.",
            400
          );
        }

        await assignBlogCategoryOrder(tx, data.ids);

        return tx.blogCategory.findMany({
          orderBy: [
            { sortOrder: "asc" },
            { createdAt: "asc" },
            { id: "asc" },
          ],
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof BlogCategoryServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};

// --------------------------------------------------
// DELETE BLOG CATEGORY
// --------------------------------------------------

export const deleteBlogCategory = async (id: string) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const category = await tx.blogCategory.findUnique({
          where: {
            id,
          },
          select: {
            id: true,
          },
        });

        if (!category) {
          throw new BlogCategoryServiceError(
            "Blog category not found.",
            404
          );
        }

        await tx.blogCategory.delete({
          where: {
            id,
          },
        });

        // Keep remaining category positions consecutive.
        await normalizeBlogCategoryOrder(tx);

        return category;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof BlogCategoryServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};
