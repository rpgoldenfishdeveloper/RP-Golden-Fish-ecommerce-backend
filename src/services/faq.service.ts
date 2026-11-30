
import prisma from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";

import type {
  CreateFaqInput,
  UpdateFaqInput,
  ReorderFaqsInput,
} from "../validators/faq.validator.js";

// --------------------------------------------------
// SERVICE ERROR
// --------------------------------------------------

export class FaqServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "FaqServiceError";
    this.statusCode = statusCode;
  }
}

// --------------------------------------------------
// PRISMA ERROR HANDLER
// --------------------------------------------------

const handlePrismaError = (error: unknown): never => {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError
  ) {
    switch (error.code) {
      case "P2002":
        throw new FaqServiceError(
          "A FAQ with conflicting ordering or data already exists",
          409
        );

      case "P2003":
        throw new FaqServiceError(
          "The referenced FAQ category does not exist",
          409
        );

      case "P2025":
        throw new FaqServiceError(
          "FAQ not found",
          404
        );

      case "P2034":
        throw new FaqServiceError(
          "A concurrent FAQ update occurred. Please try again",
          409
        );

      default:
        throw error;
    }
  }

  throw error;
};

// --------------------------------------------------
// SHARED ORDERING HELPERS
// --------------------------------------------------

type TransactionClient = Prisma.TransactionClient;

/**
 * Temporarily moves all FAQs in a category to unused positions,
 * then assigns their final contiguous positions.
 *
 * This avoids collisions with the unique constraint:
 * [categoryId, sortOrder]
 */
const assignFaqOrder = async (
  tx: TransactionClient,
  categoryId: string,
  ids: string[]
): Promise<void> => {
  if (ids.length === 0) return;

  const aggregate = await tx.faq.aggregate({
    where: { categoryId },
    _max: { sortOrder: true },
  });

  const currentMax = aggregate._max.sortOrder ?? -1;
  const temporaryStart = currentMax + ids.length + 1;

  // Move all FAQs to temporary positions first.
  for (let index = 0; index < ids.length; index++) {
    await tx.faq.update({
      where: { id: ids[index] },
      data: {
        sortOrder: temporaryStart + index,
      },
    });
  }

  // Assign final positions starting from zero.
  for (let index = 0; index < ids.length; index++) {
    await tx.faq.update({
      where: { id: ids[index] },
      data: {
        sortOrder: index,
      },
    });
  }
};

/**
 * Normalize the sortOrder of all FAQs in a category.
 */
const normalizeFaqOrder = async (
  tx: TransactionClient,
  categoryId: string
): Promise<void> => {
  const faqs = await tx.faq.findMany({
    where: { categoryId },
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
      { id: "asc" },
    ],
    select: { id: true },
  });

  await assignFaqOrder(
    tx,
    categoryId,
    faqs.map((faq) => faq.id)
  );
};

/**
 * Verify that an FAQ category exists.
 */
const ensureFaqCategoryExists = async (
  tx: TransactionClient,
  categoryId: string
): Promise<void> => {
  const category = await tx.faqCategory.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new FaqServiceError(
      "FAQ category not found",
      404
    );
  }
};

// --------------------------------------------------
// CREATE FAQ
// --------------------------------------------------

export const createFaq = async (
  data: CreateFaqInput,
  adminId: string
) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        await ensureFaqCategoryExists(
          tx,
          data.categoryId
        );

        const aggregate = await tx.faq.aggregate({
          where: {
            categoryId: data.categoryId,
          },
          _max: {
            sortOrder: true,
          },
        });

        const nextSortOrder =
          (aggregate._max.sortOrder ?? -1) + 1;

        return tx.faq.create({
          data: {
            categoryId: data.categoryId,
            question: data.question,
            answer: data.answer,
            isPublished: data.isPublished ?? false,
            sortOrder: nextSortOrder,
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
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof FaqServiceError) throw error;
    handlePrismaError(error);
  }
};

// --------------------------------------------------
// GET ALL FAQS - ADMIN
// --------------------------------------------------

export const getAllFaqs = async () => {
  try {
    return await prisma.faq.findMany({
      orderBy: [
        { category: { sortOrder: "asc" } },
        { sortOrder: "asc" },
        { createdAt: "asc" },
        { id: "asc" },
      ],
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
          },
        },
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
// GET PUBLIC FAQS
// --------------------------------------------------

export const getPublicFaqs = async () => {
  try {
    return await prisma.faq.findMany({
      where: {
        isPublished: true,
        category: {
          isActive: true,
        },
      },
      orderBy: [
        { category: { sortOrder: "asc" } },
        { sortOrder: "asc" },
        { createdAt: "asc" },
        { id: "asc" },
      ],
      select: {
        id: true,
        categoryId: true,
        question: true,
        answer: true,
        sortOrder: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });
  } catch (error) {
    handlePrismaError(error);
  }
};

// --------------------------------------------------
// GET FAQS BY CATEGORY ID - ADMIN
// --------------------------------------------------

export const getFaqsByCategoryId = async (
  categoryId: string
) => {
  try {
    const category = await prisma.faqCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new FaqServiceError(
        "FAQ category not found",
        404
      );
    }

    return await prisma.faq.findMany({
      where: { categoryId },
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
  } catch (error) {
    if (error instanceof FaqServiceError) throw error;
    handlePrismaError(error);
  }
};

// --------------------------------------------------
// GET FAQ BY ID
// --------------------------------------------------

export const getFaqById = async (id: string) => {
  try {
    const faq = await prisma.faq.findUnique({
      where: { id },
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

    if (!faq) {
      throw new FaqServiceError("FAQ not found", 404);
    }

    return faq;
  } catch (error) {
    if (error instanceof FaqServiceError) throw error;
    handlePrismaError(error);
  }
};

// --------------------------------------------------
// UPDATE FAQ
// --------------------------------------------------

export const updateFaq = async (
  id: string,
  data: UpdateFaqInput,
  adminId: string
) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const existingFaq = await tx.faq.findUnique({
          where: { id },
        });

        if (!existingFaq) {
          throw new FaqServiceError(
            "FAQ not found",
            404
          );
        }

        const targetCategoryId =
          data.categoryId ?? existingFaq.categoryId;

        // Verify the destination category.
        if (targetCategoryId !== existingFaq.categoryId) {
          await ensureFaqCategoryExists(
            tx,
            targetCategoryId
          );

          const aggregate = await tx.faq.aggregate({
            where: {
              categoryId: targetCategoryId,
            },
            _max: {
              sortOrder: true,
            },
          });

          const nextSortOrder =
            (aggregate._max.sortOrder ?? -1) + 1;

          // Move FAQ to the end of the destination category.
          const updatedFaq = await tx.faq.update({
            where: { id },
            data: {
              categoryId: targetCategoryId,
              sortOrder: nextSortOrder,
              question: data.question,
              answer: data.answer,
              isPublished: data.isPublished,
              updatedBy: adminId,
            },
            include: {
              category: true,
              updatedByAdmin: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          });

          // Normalize both categories after moving.
          await normalizeFaqOrder(
            tx,
            existingFaq.categoryId
          );

          await normalizeFaqOrder(
            tx,
            targetCategoryId
          );

          return updatedFaq;
        }

        // Normal update without changing category.
        return tx.faq.update({
          where: { id },
          data: {
            question: data.question,
            answer: data.answer,
            isPublished: data.isPublished,
            updatedBy: adminId,
          },
          include: {
            category: true,
            updatedByAdmin: {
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
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof FaqServiceError) throw error;
    handlePrismaError(error);
  }
};

// --------------------------------------------------
// REORDER FAQS WITHIN A CATEGORY
// --------------------------------------------------

export const reorderFaqs = async (
  data: ReorderFaqsInput
) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        await ensureFaqCategoryExists(
          tx,
          data.categoryId
        );

        const existingFaqs = await tx.faq.findMany({
          where: {
            categoryId: data.categoryId,
          },
          select: {
            id: true,
          },
        });

        // Require every FAQ in this category to be included.
        const existingIds = new Set(
          existingFaqs.map((faq) => faq.id)
        );

        const submittedIds = new Set(data.ids);

        const isSameSet =
          existingIds.size === submittedIds.size &&
          data.ids.every((id) => existingIds.has(id));

        if (!isSameSet) {
          throw new FaqServiceError(
            "The submitted FAQ IDs must include every FAQ in this category exactly once",
            400
          );
        }

        await assignFaqOrder(
          tx,
          data.categoryId,
          data.ids
        );

        return tx.faq.findMany({
          where: {
            categoryId: data.categoryId,
          },
          orderBy: [
            { sortOrder: "asc" },
            { createdAt: "asc" },
            { id: "asc" },
          ],
        });
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof FaqServiceError) throw error;
    handlePrismaError(error);
  }
};

// --------------------------------------------------
// DELETE FAQ
// --------------------------------------------------

export const deleteFaq = async (id: string) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const existingFaq = await tx.faq.findUnique({
          where: { id },
        });

        if (!existingFaq) {
          throw new FaqServiceError(
            "FAQ not found",
            404
          );
        }

        const deletedFaq = await tx.faq.delete({
          where: { id },
        });

        // Keep remaining positions contiguous.
        await normalizeFaqOrder(
          tx,
          existingFaq.categoryId
        );

        return deletedFaq;
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof FaqServiceError) throw error;
    handlePrismaError(error);
  }
};
