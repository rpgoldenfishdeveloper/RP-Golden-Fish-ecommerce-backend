
import prisma from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";

import type {
  CreateFaqCategoryInput,
  UpdateFaqCategoryInput,
  ReorderFaqCategoriesInput,
} from "../validators/faq-category.validator.js";

// --------------------------------------------------
// Error
// --------------------------------------------------

export class FaqCategoryServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "FaqCategoryServiceError";
    this.statusCode = statusCode;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const handlePrismaError = (error: unknown): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      throw new FaqCategoryServiceError(
        "A FAQ category with this slug or sort order already exists.",
        409
      );
    }

    if (error.code === "P2025") {
      throw new FaqCategoryServiceError(
        "FAQ category not found.",
        404
      );
    }

    if (error.code === "P2003") {
      throw new FaqCategoryServiceError(
        "Cannot delete this FAQ category because it is being used by FAQs.",
        409
      );
    }

    if (error.code === "P2034") {
      throw new FaqCategoryServiceError(
        "The FAQ category was modified by another request. Please try again.",
        409
      );
    }
  }

  throw error;
};

// --------------------------------------------------
// Reorder Helper
// --------------------------------------------------

// Temporarily move all records to unique positions above
// the current maximum before assigning their final positions.
//
// This prevents unique constraint collisions during swaps.

const assignFaqCategoryOrder = async (
  tx: Prisma.TransactionClient,
  ids: string[]
) => {
  if (ids.length === 0) return;

  const aggregate = await tx.faqCategory.aggregate({
    _max: {
      sortOrder: true,
    },
  });

  const currentMax = aggregate._max.sortOrder ?? -1;

  const temporaryStart = currentMax + ids.length + 1;

  // Phase 1: Assign temporary unique positions.
  for (let index = 0; index < ids.length; index++) {
    await tx.faqCategory.update({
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
    await tx.faqCategory.update({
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
// Normalize FAQ Category Order
// --------------------------------------------------

const normalizeFaqCategoryOrder = async (
  tx: Prisma.TransactionClient
) => {
  const categories = await tx.faqCategory.findMany({
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
    },
  });

  const ids = categories.map((category) => category.id);

  await assignFaqCategoryOrder(tx, ids);
};

// --------------------------------------------------
// Create FAQ Category
// --------------------------------------------------

export const createFaqCategory = async (
  data: CreateFaqCategoryInput,
  adminId: string
) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const existingCategory = await tx.faqCategory.findUnique({
          where: {
            slug: data.slug,
          },
          select: {
            id: true,
          },
        });

        if (existingCategory) {
          throw new FaqCategoryServiceError(
            "A FAQ category with this slug already exists.",
            409
          );
        }

        // Automatically assign the next available position.
        const aggregate = await tx.faqCategory.aggregate({
          _max: {
            sortOrder: true,
          },
        });

        const nextSortOrder =
          (aggregate._max.sortOrder ?? -1) + 1;

        return tx.faqCategory.create({
          data: {
            name: data.name,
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
    if (error instanceof FaqCategoryServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};

// --------------------------------------------------
// Get All FAQ Categories (Admin)
// --------------------------------------------------

export const getAllFaqCategories = async () => {
  return prisma.faqCategory.findMany({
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
      _count: {
        select: {
          faqs: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// Get Active FAQ Categories (Public)
// --------------------------------------------------

export const getPublicFaqCategories = async () => {
  return prisma.faqCategory.findMany({
    where: {
      isActive: true,
      faqs: {
        some: {
          isPublished: true,
        },
      },
    },
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
      { id: "asc" },
    ],
    include: {
      faqs: {
        where: {
          isPublished: true,
        },
        orderBy: [
          { sortOrder: "asc" },
          { createdAt: "asc" },
          { id: "asc" },
        ],
        select: {
          id: true,
          question: true,
          answer: true,
          sortOrder: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// Get FAQ Category By ID (Admin)
// --------------------------------------------------

export const getFaqCategoryById = async (id: string) => {
  const category = await prisma.faqCategory.findUnique({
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
      _count: {
        select: {
          faqs: true,
        },
      },
    },
  });

  if (!category) {
    throw new FaqCategoryServiceError(
      "FAQ category not found.",
      404
    );
  }

  return category;
};

// --------------------------------------------------
// Get FAQ Category By Slug (Public)
// --------------------------------------------------

export const getFaqCategoryBySlug = async (slug: string) => {
  const category = await prisma.faqCategory.findFirst({
    where: {
      slug,
      isActive: true,
    },
    include: {
      faqs: {
        where: {
          isPublished: true,
        },
        orderBy: [
          { sortOrder: "asc" },
          { createdAt: "asc" },
          { id: "asc" },
        ],
        select: {
          id: true,
          question: true,
          answer: true,
          sortOrder: true,
        },
      },
    },
  });

  if (!category) {
    throw new FaqCategoryServiceError(
      "FAQ category not found.",
      404
    );
  }

  return category;
};

// --------------------------------------------------
// Update FAQ Category
// --------------------------------------------------

export const updateFaqCategory = async (
  id: string,
  data: UpdateFaqCategoryInput,
  adminId: string
) => {
  const existingCategory = await prisma.faqCategory.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
    },
  });

  if (!existingCategory) {
    throw new FaqCategoryServiceError(
      "FAQ category not found.",
      404
    );
  }

  if (data.slug) {
    const duplicateSlug = await prisma.faqCategory.findFirst({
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
      throw new FaqCategoryServiceError(
        "A FAQ category with this slug already exists.",
        409
      );
    }
  }

  try {
    return await prisma.faqCategory.update({
      where: {
        id,
      },
      data: {
        ...data,
        updatedBy: adminId,
      },
      include: {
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
// Reorder FAQ Categories
// --------------------------------------------------

export const reorderFaqCategories = async (
  data: ReorderFaqCategoriesInput
) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const existingCategories = await tx.faqCategory.findMany({
          select: {
            id: true,
          },
        });

        const existingIds = new Set(
          existingCategories.map((category) => category.id)
        );

        // Require the complete category list.
        // This prevents accidentally omitting categories.
        if (
          data.ids.length !== existingCategories.length ||
          data.ids.some((id) => !existingIds.has(id))
        ) {
          throw new FaqCategoryServiceError(
            "The submitted category order is invalid. Refresh and try again.",
            400
          );
        }

        await assignFaqCategoryOrder(tx, data.ids);

        return tx.faqCategory.findMany({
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
    if (error instanceof FaqCategoryServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};

// --------------------------------------------------
// Delete FAQ Category
// --------------------------------------------------

export const deleteFaqCategory = async (id: string) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const category = await tx.faqCategory.findUnique({
          where: {
            id,
          },
          select: {
            id: true,
            name: true,
            faqs: {
              select: {
                id: true,
              },
            },
          },
        });

        if (!category) {
          throw new FaqCategoryServiceError(
            "FAQ category not found.",
            404
          );
        }

        if (category.faqs.length > 0) {
          throw new FaqCategoryServiceError(
            "Cannot delete this FAQ category because it contains FAQs. Reassign or delete its FAQs first.",
            409
          );
        }

        const deletedCategory = await tx.faqCategory.delete({
          where: {
            id,
          },
        });

        // Compact remaining category positions.
        await normalizeFaqCategoryOrder(tx);

        return deletedCategory;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof FaqCategoryServiceError) {
      throw error;
    }

    handlePrismaError(error);
  }
};
