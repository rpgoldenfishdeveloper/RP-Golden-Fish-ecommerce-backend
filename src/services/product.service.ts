
import prisma from "../config/database.js";
import { Prisma, ProductAvailability } from "../generated/prisma/client.js";

import type {
  CreateProductInput,
  UpdateProductInput,
} from "../validators/product.validator.js";

import type { CloudinaryImage } from "../middleware/cloudinary.middleware.js";

export class ProductServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ProductServiceError";
    this.statusCode = statusCode;
  }
}

// --------------------------------------------------
// Cloudinary Helpers
// --------------------------------------------------

// Delete newly uploaded images when a database operation fails.
const cleanupNewImages = async (images: CloudinaryImage[]) => {
  if (images.length === 0) return;

  try {
    const { default: cloudinary } = await import(
      "../config/cloudinary.js"
    );

    await Promise.all(
      images.map(async (image) => {
        try {
          await cloudinary.uploader.destroy(image.publicId);
        } catch (error) {
          console.error(
            "Failed to clean up new product image:",
            image.publicId,
            error
          );
        }
      })
    );
  } catch (error) {
    console.error(
      "Failed to initialize Cloudinary cleanup for product images:",
      error
    );
  }
};

// Delete existing product images after a successful database operation.
const deleteCloudinaryImages = async (images: CloudinaryImage[]) => {
  if (images.length === 0) return;

  try {
    const { default: cloudinary } = await import(
      "../config/cloudinary.js"
    );

    await Promise.all(
      images.map(async (image) => {
        try {
          await cloudinary.uploader.destroy(image.publicId);
        } catch (error) {
          console.error(
            "Failed to delete product image from Cloudinary:",
            image.publicId,
            error
          );
        }
      })
    );
  } catch (error) {
    console.error(
      "Failed to initialize Cloudinary image deletion:",
      error
    );
  }
};

// --------------------------------------------------
// Category Validation
// --------------------------------------------------

const validateProductCategory = async (categoryId: string) => {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  });

  if (!category) {
    throw new ProductServiceError("Category not found", 404);
  }

  if (!category.isActive) {
    throw new ProductServiceError(
      "Cannot assign a product to an inactive category",
      400
    );
  }

  return category;
};

// --------------------------------------------------
// Create Product (Admin)
// --------------------------------------------------

export const createProduct = async (
  data: CreateProductInput,
  adminId: string,
  images: CloudinaryImage[]
) => {
  try {
    if (!images || images.length === 0) {
      throw new ProductServiceError(
        "At least one product image is required",
        400
      );
    }

    const existingProduct = await prisma.product.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });

    if (existingProduct) {
      throw new ProductServiceError(
        "A product with this slug already exists",
        409
      );
    }

    await validateProductCategory(data.categoryId);

    return await prisma.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,

        images: images as unknown as Prisma.InputJsonValue,

        videoUrl: data.videoUrl ?? null,
        price: data.price ?? null,
        showPrice: data.showPrice ?? true,
        availability: data.availability ?? ProductAvailability.AVAILABLE,

        categoryId: data.categoryId,
        createdBy: adminId,
      },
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
            email: true,
          },
        },
      },
    });
  } catch (error) {
    // Remove uploaded images if creation fails.
    await cleanupNewImages(images);
    throw error;
  }
};

// --------------------------------------------------
// Get All Products (Admin)
// --------------------------------------------------

export const getAllProducts = async () => {
  return prisma.product.findMany({
    orderBy: {
      createdAt: "asc",
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
          parentId: true,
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
// Get Public Products (Storefront)
// --------------------------------------------------

export const getPublicProducts = async () => {
  return prisma.product.findMany({
    where: {
      availability: "AVAILABLE",
      category: {
        isActive: true,
      },
    },
    orderBy: {
      createdAt: "asc",
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// Get Product By ID (Admin)
// --------------------------------------------------

export const getProductById = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: {
        include: {
          parent: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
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

  if (!product) {
    throw new ProductServiceError("Product not found", 404);
  }

  return product;
};

// --------------------------------------------------
// Get Product By Slug (Public)
// --------------------------------------------------

export const getProductBySlug = async (slug: string) => {
  const product = await prisma.product.findFirst({
    where: {
      slug,
      availability: "AVAILABLE",
      category: {
        isActive: true,
      },
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });

  if (!product) {
    throw new ProductServiceError("Product not found", 404);
  }

  return product;
};

// --------------------------------------------------
// Update Product (Admin)
// --------------------------------------------------

export const updateProduct = async (
  id: string,
  data: UpdateProductInput,
  adminId: string,
  newImages?: CloudinaryImage[]
) => {
  const uploadedImages = newImages ?? [];

  try {
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        images: true,
      },
    });

    if (!existingProduct) {
      throw new ProductServiceError("Product not found", 404);
    }

    // Validate category only when categoryId is being changed.
    if (data.categoryId !== undefined) {
      await validateProductCategory(data.categoryId);
    }

    // Check whether the new slug belongs to another product.
    if (data.slug !== undefined) {
      const duplicateProduct = await prisma.product.findFirst({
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

      if (duplicateProduct) {
        throw new ProductServiceError(
          "A product with this slug already exists",
          409
        );
      }
    }

    const oldImages = existingProduct.images as unknown as CloudinaryImage[];

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        ...data,

        // Replace the existing gallery only when new images are uploaded.
        ...(uploadedImages.length > 0
          ? {
              images:
                uploadedImages as unknown as Prisma.InputJsonValue,
            }
          : {}),

        updatedBy: adminId,
      },
      include: {
        category: {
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

    // Delete old images only after a successful database update.
    if (uploadedImages.length > 0 && Array.isArray(oldImages)) {
      await deleteCloudinaryImages(oldImages);
    }

    return updatedProduct;
  } catch (error) {
    // Remove newly uploaded images if the update fails.
    await cleanupNewImages(uploadedImages);
    throw error;
  }
};

// --------------------------------------------------
// Delete Product (Admin)
// --------------------------------------------------

export const deleteProduct = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      images: true,
    },
  });

  if (!product) {
    throw new ProductServiceError("Product not found", 404);
  }

  // Delete the database record first.
  const deletedProduct = await prisma.product.delete({
    where: { id },
  });

  // Delete all Cloudinary images after successful deletion.
  const images = product.images as unknown as CloudinaryImage[];

  if (Array.isArray(images)) {
    await deleteCloudinaryImages(images);
  }

  return deletedProduct;
};
