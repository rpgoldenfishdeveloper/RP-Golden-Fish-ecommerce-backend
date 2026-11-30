
import prisma from "../config/database.js";

import { comparePassword } from "../utils/password.js";

import { generateAccessToken } from "../utils/jwt.js";

import {
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from "../utils/refreshToken.js";

// --------------------------------------------------
// Types
// --------------------------------------------------

interface LoginInput {
  email: string;
  password: string;
}

interface CreateSessionInput {
  adminUserId: string;
  userAgent?: string;
  ipAddress?: string;
}

// --------------------------------------------------
// Create Refresh Token Session
// --------------------------------------------------

export const createAdminSession = async ({
  adminUserId,
  userAgent,
  ipAddress,
}: CreateSessionInput) => {
  const refreshToken = generateRefreshToken();

  const refreshTokenHash = hashRefreshToken(refreshToken);

  const expiresAt = getRefreshTokenExpiry();

  const session = await prisma.adminSession.create({
    data: {
      adminUserId,
      refreshTokenHash,
      expiresAt,
      userAgent,
      ipAddress,
    },
  });

  return {
    refreshToken,
    sessionId: session.id,
    expiresAt: session.expiresAt,
  };
};

// --------------------------------------------------
// Admin Login
// --------------------------------------------------

export const loginAdmin = async ({
  email,
  password,
}: LoginInput) => {
  const admin = await prisma.adminUser.findUnique({
    where: {
      email,
    },
  });

  if (!admin || !admin.isActive) {
    throw new Error("Invalid email or password.");
  }

  const isPasswordValid = await comparePassword(
    password,
    admin.passwordHash
  );

  if (!isPasswordValid) {
    throw new Error("Invalid email or password.");
  }

  // Include the password version in the access token.
  const accessToken = generateAccessToken({
    sub: admin.id,
    email: admin.email,
    role: admin.role,
    pwdv: admin.passwordChangedAt?.getTime() ?? null,
  });

  const session = await createAdminSession({
    adminUserId: admin.id,
  });

  await prisma.adminUser.update({
    where: {
      id: admin.id,
    },
    data: {
      lastLoginAt: new Date(),
    },
  });

  return {
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
    accessToken,
    refreshToken: session.refreshToken,
    refreshTokenExpiresAt: session.expiresAt,
  };
};

// --------------------------------------------------
// Refresh Access Token and Rotate Refresh Token
// --------------------------------------------------

export const refreshAdminSession = async (
  currentRefreshToken: string
) => {
  if (!currentRefreshToken) {
    throw new Error("Refresh token is required.");
  }

  const currentTokenHash = hashRefreshToken(
    currentRefreshToken
  );

  const newRefreshToken = generateRefreshToken();

  const newRefreshTokenHash = hashRefreshToken(
    newRefreshToken
  );

  const newExpiresAt = getRefreshTokenExpiry();

  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const existingSession = await tx.adminSession.findUnique({
      where: {
        refreshTokenHash: currentTokenHash,
      },
      include: {
        adminUser: true,
      },
    });

    if (
      !existingSession ||
      existingSession.revokedAt ||
      existingSession.expiresAt <= now
    ) {
      throw new Error("Invalid or expired refresh token.");
    }

    if (!existingSession.adminUser.isActive) {
      throw new Error("Your account has been deactivated.");
    }

    const revokedSession = await tx.adminSession.updateMany({
      where: {
        id: existingSession.id,
        revokedAt: null,
        expiresAt: {
          gt: now,
        },
      },
      data: {
        revokedAt: now,
      },
    });

    if (revokedSession.count !== 1) {
      throw new Error("Refresh token has already been used.");
    }

    const newSession = await tx.adminSession.create({
      data: {
        adminUserId: existingSession.adminUserId,
        refreshTokenHash: newRefreshTokenHash,
        expiresAt: newExpiresAt,
        userAgent: existingSession.userAgent,
        ipAddress: existingSession.ipAddress,
      },
    });

    // Include the current password version in the new access token.
    const accessToken = generateAccessToken({
      sub: existingSession.adminUser.id,
      email: existingSession.adminUser.email,
      role: existingSession.adminUser.role,
      pwdv:
        existingSession.adminUser.passwordChangedAt?.getTime() ??
        null,
    });

    return {
      admin: {
        id: existingSession.adminUser.id,
        name: existingSession.adminUser.name,
        email: existingSession.adminUser.email,
        role: existingSession.adminUser.role,
      },
      accessToken,
      refreshToken: newRefreshToken,
      refreshTokenExpiresAt: newSession.expiresAt,
    };
  });

  return result;
};

// --------------------------------------------------
// Admin Logout
// --------------------------------------------------

export const logoutAdmin = async (
  currentRefreshToken: string
): Promise<void> => {
  if (!currentRefreshToken) {
    return;
  }

  const refreshTokenHash = hashRefreshToken(
    currentRefreshToken
  );

  await prisma.adminSession.updateMany({
    where: {
      refreshTokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};
