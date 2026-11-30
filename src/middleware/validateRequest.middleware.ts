
import type { RequestHandler } from "express";
import type { ZodType } from "zod";

export const validateRequest = (
  schema: ZodType<any>
): RequestHandler => {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    if (result.data.body !== undefined) {
      req.body = result.data.body;
    }

    return next();
  };
};
