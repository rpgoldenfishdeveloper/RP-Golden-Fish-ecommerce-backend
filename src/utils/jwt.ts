
import jwt, { type SignOptions } from "jsonwebtoken";

export interface AdminTokenPayload {
  sub: string;
  email: string;
  role: "ADMIN" | "MODERATOR";

  // Password version at the time the token was issued.
  // Null supports existing accounts that have not changed
  // their password since this feature was introduced.
  pwdv?: number | null;
}

export class TokenExpiredError extends Error {
  constructor() {
    super("Access token has expired.");
    this.name = "TokenExpiredError";
  }
}

export class InvalidTokenError extends Error {
  constructor() {
    super("Invalid access token.");
    this.name = "InvalidTokenError";
  }
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return secret;
};

export const generateAccessToken = (
  payload: AdminTokenPayload
): string => {
  const expiresIn = (
    process.env.ACCESS_TOKEN_EXPIRES_IN || "15m"
  ) as SignOptions["expiresIn"];

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn,
  });
};

export const verifyAccessToken = (
  token: string
): AdminTokenPayload => {
  try {
    const decoded = jwt.verify(token, getJwtSecret());

    if (
      typeof decoded === "string" ||
      !decoded.sub ||
      !decoded.email ||
      (decoded.role !== "ADMIN" &&
        decoded.role !== "MODERATOR")
    ) {
      throw new InvalidTokenError();
    }

    const pwdv = decoded.pwdv;

    if (
      pwdv !== undefined &&
      pwdv !== null &&
      (typeof pwdv !== "number" ||
        !Number.isFinite(pwdv))
    ) {
      throw new InvalidTokenError();
    }

    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      ...(pwdv !== undefined && { pwdv }),
    };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new TokenExpiredError();
    }

    if (
      error instanceof InvalidTokenError ||
      error instanceof TokenExpiredError
    ) {
      throw error;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      throw new InvalidTokenError();
    }

    throw error;
  }
};
