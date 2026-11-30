import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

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

  const status = err.statusCode || 500;

  if (status === 500) console.error(err);

  res.status(status).json({
    message: status === 500 ? "Something went wrong" : err.message,
    ...(err.details && { details: err.details }),
    ...(env.NODE_ENV === "development" && status === 500 && { stack: err.stack }),
  });
};
