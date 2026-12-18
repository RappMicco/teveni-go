import { z } from "zod";
import { AppError } from "../utils/AppError.js";

export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      throw new AppError("Invalid input!", 400, z.flattenError(result.error).fieldErrors);
    }

    if (source === "body") req.body = result.data;
    else req.validated = { ...req.validated, [source]: result.data };

    next();
  };
