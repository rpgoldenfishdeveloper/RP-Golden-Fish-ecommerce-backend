
import prisma from "../config/database.js";

import { ApiError } from "../middleware/error.middleware.js";

import {
  comparePassword,
  hashPassword,
} from "../utils/password.js";

import type {
  ChangePasswordInput,
} from "../validators/user.validator.js";

// --------------------------------------------------
// Change Own Password
// --------------------------------------------------

export const changeOwnPassword = async (
  adminId: string,
  input: ChangePasswordInput
): Promise<void> => {
  const admin = await prisma.adminUser.findUnique({
    where: {
      id: adminId,
    },
    select: {
      id: true,
      passwordHash: true,
      isActive: true,
    },
  });

  if (!admin || !admin.isActive) {
    throw new ApiError(
      401,
      "Your account is unavailable. Please log in again."
    );
  }

  // Verify the current password.
  const isCurrentPasswordValid = await comparePassword(
    input.currentPassword,
    admin.passwordHash
  );

  if (!isCurrentPasswordValid) {
    throw new ApiError(
      400,
      "Your current password is incorrect."
    );
  }

  // Hash the new password.
  const newPasswordHash = await hashPassword(
    input.newPassword
  );

  const passwordChangedAt = new Date();

  // Update password and revoke every refresh session
  // atomically.
  await prisma.$transaction(async (tx) => {
    const updateResult = await tx.adminUser.updateMany({
      where: {
        id: adminId,
        isActive: true,
        passwordHash: admin.passwordHash,
      },
      data: {
        passwordHash: newPasswordHash,
        passwordChangedAt,
      },
    });

    // Protect against concurrent password changes.
    if (updateResult.count !== 1) {
      throw new ApiError(
        409,
        "Your password was changed by another request. Please log in again."
      );
    }

    await tx.adminSession.updateMany({
      where: {
        adminUserId: adminId,
        revokedAt: null,
      },
      data: {
        revokedAt: passwordChangedAt,
      },
    });
  });
};
