import { z } from "zod";
import { AppError } from "../utils/AppError.js";

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    throw new AppError("Invalid input!", 400, z.flattenError(result.error).fieldErrors);
  }

  req.body = result.data;
  next();
};
