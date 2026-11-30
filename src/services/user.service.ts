
import prisma from "../config/database.js";

import { Prisma } from "../generated/prisma/client.js";

import { hashPassword } from "../utils/password.js";

import type {
  CreateUserInput,
  UpdateUserInput,
  UpdateUserRoleInput,
  UpdateUserStatusInput,
  ListUsersQuery,
} from "../validators/user.validator.js";

// --------------------------------------------------
// Service Error
// --------------------------------------------------

export class UserServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "UserServiceError";
    this.statusCode = statusCode;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getPublicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AdminUserSelect;

// Prevent an admin from modifying or deleting their own account.
const preventSelfManagement = (
  targetId: string,
  actorId: string
): void => {
  if (targetId === actorId) {
    throw new UserServiceError(
      "You cannot modify or delete your own account through user management.",
      403
    );
  }
};

// Lock active ADMIN rows before checking the last-admin rule.
const lockActiveAdmins = async (
  tx: Prisma.TransactionClient
): Promise<void> => {
  await tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id"
    FROM "admin_users"
    WHERE "role" = 'ADMIN'
      AND "isActive" = true
    FOR UPDATE
  `;
};

// Ensure at least one active ADMIN remains.
const ensureAnotherActiveAdminExists = async (
  tx: Prisma.TransactionClient,
  targetId: string
): Promise<void> => {
  const activeAdminCount = await tx.adminUser.count({
    where: {
      role: "ADMIN",
      isActive: true,
      id: {
        not: targetId,
      },
    },
  });

  if (activeAdminCount < 1) {
    throw new UserServiceError(
      "The last active administrator cannot be deactivated, demoted, or deleted.",
      409
    );
  }
};

// --------------------------------------------------
// List All Users (No Backend Pagination)
// --------------------------------------------------

export const getAllUsers = async (
  filters: ListUsersQuery
) => {
  const {
    search,
    role,
    isActive,
  } = filters;

  const where: Prisma.AdminUserWhereInput = {
    ...(role && { role }),
    ...(isActive !== undefined && { isActive }),
    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          email: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    }),
  };

  const users = await prisma.adminUser.findMany({
    where,
    select: getPublicUserSelect,
    orderBy: {
      createdAt: "desc",
    },
  });

  return { users };
};

// --------------------------------------------------
// Get User By ID
// --------------------------------------------------

export const getUserById = async (
  userId: string
) => {
  const user = await prisma.adminUser.findUnique({
    where: {
      id: userId,
    },
    select: getPublicUserSelect,
  });

  if (!user) {
    throw new UserServiceError(
      "User account not found.",
      404
    );
  }

  return user;
};

// --------------------------------------------------
// Create User
// --------------------------------------------------

export const createUser = async (
  input: CreateUserInput
) => {
  const {
    name,
    email,
    password,
    role,
    isActive,
  } = input;

  const existingUser = await prisma.adminUser.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    throw new UserServiceError(
      "An account with this email address already exists.",
      409
    );
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.adminUser.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      isActive,
      passwordChangedAt: new Date(),
    },
    select: getPublicUserSelect,
  });

  return user;
};

// --------------------------------------------------
// Update User Information
// --------------------------------------------------

export const updateUser = async (
  userId: string,
  actorId: string,
  input: UpdateUserInput
) => {
  preventSelfManagement(userId, actorId);

  const existingUser = await prisma.adminUser.findUnique({
    where: {
      id: userId,
    },
  });

  if (!existingUser) {
    throw new UserServiceError(
      "User account not found.",
      404
    );
  }

  if (input.email && input.email !== existingUser.email) {
    const duplicateEmail = await prisma.adminUser.findUnique({
      where: {
        email: input.email,
      },
      select: {
        id: true,
      },
    });

    if (duplicateEmail) {
      throw new UserServiceError(
        "An account with this email address already exists.",
        409
      );
    }
  }

  const user = await prisma.adminUser.update({
    where: {
      id: userId,
    },
    data: {
      ...(input.name !== undefined && {
        name: input.name,
      }),
      ...(input.email !== undefined && {
        email: input.email,
      }),
    },
    select: getPublicUserSelect,
  });

  return user;
};

// --------------------------------------------------
// Update User Role
// --------------------------------------------------

export const updateUserRole = async (
  userId: string,
  actorId: string,
  input: UpdateUserRoleInput
) => {
  preventSelfManagement(userId, actorId);

  return prisma.$transaction(async (tx) => {
    await lockActiveAdmins(tx);

    const existingUser = await tx.adminUser.findUnique({
      where: {
        id: userId,
      },
    });

    if (!existingUser) {
      throw new UserServiceError(
        "User account not found.",
        404
      );
    }

    const isRemovingActiveAdmin =
      existingUser.role === "ADMIN" &&
      existingUser.isActive &&
      input.role !== "ADMIN";

    if (isRemovingActiveAdmin) {
      await ensureAnotherActiveAdminExists(
        tx,
        userId
      );
    }

    const user = await tx.adminUser.update({
      where: {
        id: userId,
      },
      data: {
        role: input.role,
      },
      select: getPublicUserSelect,
    });

    if (existingUser.role !== input.role) {
      await tx.adminSession.updateMany({
        where: {
          adminUserId: userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    }

    return user;
  });
};

// --------------------------------------------------
// Update User Status
// --------------------------------------------------

export const updateUserStatus = async (
  userId: string,
  actorId: string,
  input: UpdateUserStatusInput
) => {
  preventSelfManagement(userId, actorId);

  return prisma.$transaction(async (tx) => {
    await lockActiveAdmins(tx);

    const existingUser = await tx.adminUser.findUnique({
      where: {
        id: userId,
      },
    });

    if (!existingUser) {
      throw new UserServiceError(
        "User account not found.",
        404
      );
    }

    const isDeactivatingLastAdmin =
      existingUser.role === "ADMIN" &&
      existingUser.isActive &&
      !input.isActive;

    if (isDeactivatingLastAdmin) {
      await ensureAnotherActiveAdminExists(
        tx,
        userId
      );
    }

    const user = await tx.adminUser.update({
      where: {
        id: userId,
      },
      data: {
        isActive: input.isActive,
      },
      select: getPublicUserSelect,
    });

    if (!input.isActive) {
      await tx.adminSession.updateMany({
        where: {
          adminUserId: userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    }

    return user;
  });
};

// --------------------------------------------------
// Delete User
// --------------------------------------------------

export const deleteUser = async (
  userId: string,
  actorId: string
) => {
  preventSelfManagement(userId, actorId);

  try {
    return await prisma.$transaction(async (tx) => {
      await lockActiveAdmins(tx);

      const existingUser = await tx.adminUser.findUnique({
        where: {
          id: userId,
        },
      });

      if (!existingUser) {
        throw new UserServiceError(
          "User account not found.",
          404
        );
      }

      if (
        existingUser.role === "ADMIN" &&
        existingUser.isActive
      ) {
        await ensureAnotherActiveAdminExists(
          tx,
          userId
        );
      }

      await tx.adminUser.delete({
        where: {
          id: userId,
        },
      });

      return {
        id: userId,
        message: "User account deleted successfully.",
      };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw new UserServiceError(
        "This account has created products or categories and cannot be permanently deleted. Deactivate the account instead.",
        409
      );
    }

    throw error;
  }
};
