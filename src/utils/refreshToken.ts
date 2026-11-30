
import { createHash, randomBytes } from "node:crypto";

export const generateRefreshToken = (): string => {
  return randomBytes(64).toString("hex");
};

export const hashRefreshToken = (token: string): string => {
  return createHash("sha256")
    .update(token)
    .digest("hex");
};

export const getRefreshTokenExpiry = (): Date => {
  const days = Number(
    process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS || 7
  );

  if (!Number.isInteger(days) || days <= 0) {
    throw new Error("Invalid refresh token expiration configuration.");
  }

  const expiry = new Date();

  expiry.setDate(expiry.getDate() + days);

  return expiry;
};
