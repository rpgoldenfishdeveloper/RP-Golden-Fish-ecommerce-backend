
import { z } from "zod";

// --------------------------------------------------
// Shared Validation Helpers
// --------------------------------------------------

const adminRoleSchema = z.enum(["ADMIN", "MODERATOR"]);

const passwordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters")
  .max(72, "Password cannot exceed 72 characters")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password cannot exceed 72 bytes"
  );

const emailSchema = z
  .string()
  .trim()
  .email("Please provide a valid email address")
  .max(255, "Email cannot exceed 255 characters")
  .transform((email) => email.toLowerCase());

const nameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(150, "Name cannot exceed 150 characters");

const userIdParams = z.object({
  id: z.string().uuid("Invalid user ID"),
});

// --------------------------------------------------
// List Users
// --------------------------------------------------

const optionalBoolean = z.preprocess(
  (value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  },
  z.boolean().optional()
);

export const listUsersSchema = z.object({
  query: z.object({
    search: z
      .string()
      .trim()
      .max(150, "Search cannot exceed 150 characters")
      .optional(),

    role: adminRoleSchema.optional(),

    isActive: optionalBoolean,
  }),
});

// --------------------------------------------------
// Create User
// --------------------------------------------------

export const createUserSchema = z.object({
  body: z
    .object({
      name: nameSchema,
      email: emailSchema,
      password: passwordSchema,
      confirmPassword: z.string(),
      role: adminRoleSchema,
      isActive: z.boolean().optional().default(true),
    })
    .refine(
      (data) => data.password === data.confirmPassword,
      {
        message: "Passwords do not match",
        path: ["confirmPassword"],
      }
    ),
});

// --------------------------------------------------
// Update User Information
// --------------------------------------------------

export const updateUserSchema = z.object({
  params: userIdParams,

  body: z
    .object({
      name: nameSchema.optional(),
      email: emailSchema.optional(),
    })
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one field is required for update"
    ),
});

// --------------------------------------------------
// Update User Role
// --------------------------------------------------

export const updateUserRoleSchema = z.object({
  params: userIdParams,

  body: z.object({
    role: adminRoleSchema,
  }),
});

// --------------------------------------------------
// Update User Status
// --------------------------------------------------

export const updateUserStatusSchema = z.object({
  params: userIdParams,

  body: z.object({
    isActive: z.boolean(),
  }),
});

// --------------------------------------------------
// Get / Delete User By ID
// --------------------------------------------------

export const userIdSchema = z.object({
  params: userIdParams,
});

// --------------------------------------------------
// Change Own Password
// --------------------------------------------------

export const changePasswordSchema = z.object({
  body: z
    .object({
      currentPassword: z
        .string()
        .min(1, "Current password is required"),

      newPassword: passwordSchema,
    })
    .refine(
      (data) => data.currentPassword !== data.newPassword,
      {
        message: "New password must be different from current password",
        path: ["newPassword"],
      }
    ),
});

// --------------------------------------------------
// Types
// --------------------------------------------------

export type CreateUserInput = z.infer<
  typeof createUserSchema
>["body"];

export type UpdateUserInput = z.infer<
  typeof updateUserSchema
>["body"];

export type UpdateUserRoleInput = z.infer<
  typeof updateUserRoleSchema
>["body"];

export type UpdateUserStatusInput = z.infer<
  typeof updateUserStatusSchema
>["body"];

export type ChangePasswordInput = z.infer<
  typeof changePasswordSchema
>["body"];

export type ListUsersQuery = z.infer<
  typeof listUsersSchema
>["query"];
