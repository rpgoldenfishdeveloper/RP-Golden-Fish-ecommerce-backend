
import prisma from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
  ReorderCategoriesInput,
} from "../validators/category.validator.js";

import type { CloudinaryImage } from "../middleware/cloudinary.middleware.js";

export class CategoryServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "CategoryServiceError";
    this.statusCode = statusCode;
  }
}

// Validate parent category.
const validateParentCategory = async (parentId: string) => {
  const parent = await prisma.category.findUnique({
    where: { id: parentId },
    select: { id: true },
  });

  if (!parent) {
    throw new CategoryServiceError("Parent category not found", 404);
  }
};

// Prevent circular category relationships.

const validateCategoryHierarchy = async (
  categoryId: string,
  parentId: string | null
): Promise<void> => {
  if (!parentId) return;

  let currentParentId: string | null = parentId;

  while (currentParentId !== null) {
    if (currentParentId === categoryId) {
      throw new CategoryServiceError(
        "Invalid category hierarchy: circular relationship detected",
        400
      );
    }

    const parentCategory: { parentId: string | null } | null =
      await prisma.category.findUnique({
        where: { id: currentParentId },
        select: { parentId: true },
      });

    if (!parentCategory) {
      throw new CategoryServiceError("Parent category not found", 404);
    }

    currentParentId = parentCategory.parentId;
  }
};


// Get the next available position under a parent.
const getNextSortOrder = async (
  parentId: string | null,
  excludeId?: string
): Promise<number> => {
  const result = await prisma.category.aggregate({
    where: {
      parentId,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    _max: {
      sortOrder: true,
    },
  });

  return (result._max.sortOrder ?? -1) + 1;
};

// Create category.
export const createCategory = async (
  data: CreateCategoryInput,
  adminId: string,
  image: CloudinaryImage
) => {
  const existingCategory = await prisma.category.findUnique({
    where: { slug: data.slug },
    select: { id: true },
  });

  if (existingCategory) {
    throw new CategoryServiceError(
      "A category with this slug already exists",
      409
    );
  }

  const parentId = data.parentId ?? null;

  if (parentId) {
    await validateParentCategory(parentId);
  }

  const sortOrder =
    data.sortOrder ?? (await getNextSortOrder(parentId));

  try {
    return await prisma.category.create({
      data: {
        name: data.name,
        slug: data.slug,
        image: {
          url: image.url,
          publicId: image.publicId,
        } as Prisma.InputJsonValue,
        description: data.description,
        parentId,
        sortOrder,
        isActive: data.isActive ?? true,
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
  } catch (error) {
    // Remove uploaded image if database creation fails.
    try {
      const { default: cloudinary } = await import(
        "../config/cloudinary.js"
      );

      await cloudinary.uploader.destroy(image.publicId);
    } catch (cleanupError) {
      console.error(
        "Failed to clean up Cloudinary image after category creation failure:",
        cleanupError
      );
    }

    throw error;
  }
};

// Get all categories (Admin).
export const getAllCategories = async () => {
  return prisma.category.findMany({
    orderBy: [
      { parentId: "asc" },
      { sortOrder: "asc" },
      { createdAt: "asc" },
    ],
    include: {
      parent: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      children: {
        orderBy: [
          { sortOrder: "asc" },
          { createdAt: "asc" },
        ],
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
          sortOrder: true,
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

// Get active categories (Public storefront).
export const getPublicCategories = async () => {
  return prisma.category.findMany({
    where: {
      isActive: true,
      parentId: null,
    },
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
    ],
    include: {
      children: {
        where: {
          isActive: true,
        },
        orderBy: [
          { sortOrder: "asc" },
          { createdAt: "asc" },
        ],
      },
    },
  });
};

// Get category by ID (Admin).
export const getCategoryById = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      parent: true,
      children: {
        orderBy: [
          { sortOrder: "asc" },
          { createdAt: "asc" },
        ],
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

  if (!category) {
    throw new CategoryServiceError("Category not found", 404);
  }

  return category;
};

// Get category by slug (Public storefront).
export const getCategoryBySlug = async (slug: string) => {
  const category = await prisma.category.findFirst({
    where: {
      slug,
      isActive: true,
    },
    include: {
      parent: true,
      children: {
        where: {
          isActive: true,
        },
        orderBy: [
          { sortOrder: "asc" },
          { createdAt: "asc" },
        ],
      },
    },
  });

  if (!category) {
    throw new CategoryServiceError("Category not found", 404);
  }

  return category;
};

// Update category.
export const updateCategory = async (
  id: string,
  data: UpdateCategoryInput,
  adminId: string,
  newImage?: CloudinaryImage
) => {
  const existingCategory = await prisma.category.findUnique({
    where: { id },
    select: {
      id: true,
      image: true,
      parentId: true,
      sortOrder: true,
    },
  });

  if (!existingCategory) {
    throw new CategoryServiceError("Category not found", 404);
  }

  if (data.slug && data.slug !== undefined) {
    const duplicateSlug = await prisma.category.findFirst({
      where: {
        slug: data.slug,
        id: { not: id },
      },
      select: { id: true },
    });

    if (duplicateSlug) {
      throw new CategoryServiceError(
        "A category with this slug already exists",
        409
      );
    }
  }

  const newParentId =
    data.parentId !== undefined
      ? data.parentId
      : existingCategory.parentId;

  if (newParentId) {
    await validateCategoryHierarchy(id, newParentId);
  }

  const parentChanged = newParentId !== existingCategory.parentId;

  let sortOrder = data.sortOrder;

  if (parentChanged && sortOrder === undefined) {
    sortOrder = await getNextSortOrder(newParentId, id);
  }

  const oldImage = existingCategory.image as {
    url?: string;
    publicId?: string;
  } | null;

  try {
    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.isActive !== undefined
          ? { isActive: data.isActive }
          : {}),
        ...(data.parentId !== undefined
          ? { parentId: data.parentId }
          : {}),
        ...(sortOrder !== undefined ? { sortOrder } : {}),
        ...(newImage
          ? {
              image: {
                url: newImage.url,
                publicId: newImage.publicId,
              } as Prisma.InputJsonValue,
            }
          : {}),
        updatedBy: adminId,
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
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

    // Delete old image only after successful database update.
    if (newImage && oldImage?.publicId) {
      try {
        const { default: cloudinary } = await import(
          "../config/cloudinary.js"
        );

        await cloudinary.uploader.destroy(oldImage.publicId);
      } catch (cleanupError) {
        console.error(
          "Failed to delete old category image from Cloudinary:",
          cleanupError
        );
      }
    }

    return updatedCategory;
  } catch (error) {
    // Remove newly uploaded image if database update fails.
    if (newImage) {
      try {
        const { default: cloudinary } = await import(
          "../config/cloudinary.js"
        );

        await cloudinary.uploader.destroy(newImage.publicId);
      } catch (cleanupError) {
        console.error(
          "Failed to clean up new Cloudinary image after update failure:",
          cleanupError
        );
      }
    }

    throw error;
  }
};

// Reorder categories within the same parent.
export const reorderCategories = async (
  data: ReorderCategoriesInput,
  adminId: string
) => {
  const parentId = data.parentId ?? null;

  return prisma.$transaction(async (tx) => {
    if (parentId) {
      const parent = await tx.category.findUnique({
        where: { id: parentId },
        select: { id: true },
      });

      if (!parent) {
        throw new CategoryServiceError("Parent category not found", 404);
      }
    }

    const existingCategories = await tx.category.findMany({
      where: { parentId },
      select: { id: true },
    });

    const existingIds = new Set(
      existingCategories.map((category) => category.id)
    );

    if (
      existingIds.size !== data.ids.length ||
      data.ids.some((id) => !existingIds.has(id))
    ) {
      throw new CategoryServiceError(
        "The supplied category IDs must include every category under this parent exactly once",
        400
      );
    }

    const updatedCategories = [];

    for (const [index, id] of data.ids.entries()) {
      const category = await tx.category.update({
        where: { id },
        data: {
          sortOrder: index,
          updatedBy: adminId,
        },
      });

      updatedCategories.push(category);
    }

    return updatedCategories;
  });
};

// Delete category.
export const deleteCategory = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      image: true,
      children: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!category) {
    throw new CategoryServiceError("Category not found", 404);
  }

  if (category.children.length > 0) {
    throw new CategoryServiceError(
      "Cannot delete this category because it has child categories. Delete or reassign the child categories first.",
      409
    );
  }

  const deletedCategory = await prisma.category.delete({
    where: { id },
  });

  const image = category.image as {
    url?: string;
    publicId?: string;
  } | null;

  if (image?.publicId) {
    try {
      const { default: cloudinary } = await import(
        "../config/cloudinary.js"
      );

      await cloudinary.uploader.destroy(image.publicId);
    } catch (cleanupError) {
      console.error(
        "Failed to delete category image from Cloudinary:",
        cleanupError
      );
    }
  }

  return deletedCategory;
};
