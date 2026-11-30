
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  updateUserRole,
  updateUserStatus,
  deleteUser,
  UserServiceError,
} from "../services/user.service.js";

import {
  listUsersSchema,
} from "../validators/user.validator.js";

// --------------------------------------------------
// Create User
// --------------------------------------------------

export const createUserController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await createUser(req.body);

    res.status(201).json({
      success: true,
      message: "User account created successfully.",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get All Users
// --------------------------------------------------

export const getAllUsersController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Express query parameters are strings.
    // Parse them here to apply Zod coercion and defaults.
    const { query } = listUsersSchema.parse({
      query: req.query,
    });

    const result = await getAllUsers(query);

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get User By ID
// --------------------------------------------------

export const getUserByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await getUserById(
      req.params.id as string
    );

    res.status(200).json({
      success: true,
      message: "User retrieved successfully.",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Update User Information
// --------------------------------------------------

export const updateUserController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;

    const user = await updateUser(
      req.params.id as string,
      adminId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "User information updated successfully.",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Update User Role
// --------------------------------------------------

export const updateUserRoleController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;

    const user = await updateUserRole(
      req.params.id as string,
      adminId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Update User Status
// --------------------------------------------------

export const updateUserStatusController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;

    const user = await updateUserStatus(
      req.params.id as string,
      adminId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "User status updated successfully.",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Delete User
// --------------------------------------------------

export const deleteUserController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = res.locals.admin.id;

    const result = await deleteUser(
      req.params.id as string,
      adminId
    );

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
      },
    });
  } catch (error) {
    next(error);
  }
};


void UserServiceError;
