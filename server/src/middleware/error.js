import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";
import multer from "multer";
import { MAX_PHOTO_SIZE_MB } from "../constants/uploads.js";

export const notFound = (req, res, next) => {
  next(new AppError(`Route not found:  ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (err, req, res, _next) => {
  if (err.name === "CastError") {
    err = new AppError("Invalid ID", 400);
  }

  if (err.code === 11000) {
    err = new AppError(`Duplicate value: ${Object.keys(err.keyValue).join(", ")}`, 409);
  }

  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: `Each photo must be ${MAX_PHOTO_SIZE_MB} MB or less!`,
      LIMIT_FILE_COUNT: "Too many photos in one upload.",
      LIMIT_UNEXPECTED_FILE: `Too many photos, or the field name is not "photos".`,
      MISSING_FIELD_NAME: 'The file field needs a name. Use "photos".',
    };
    err = new AppError(messages[err.code] ?? "Upload failed", 400);
  }

  const status = err.statusCode || 500;

  if (status === 500) console.error(err);

  res.status(status).json({
    message: status === 500 ? "Something went wrong" : err.message,
    ...(err.details && { details: err.details }),
    ...(env.NODE_ENV === "development" && status === 500 && { stack: err.stack }),
  });
};
