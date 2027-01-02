import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { AUTH_COOKIE, verifyToken, toPublicUser } from "../services/auth.service.js";

export const requireAuth = async (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];

  if (!token) throw new AppError("Please log in", 401);

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AppError("Your session has expired. Please log in again.", 401);
  }
  const user = await User.findById(payload.sub).lean();
  if (!user || !user.isActive) throw new AppError("Please log in.", 401);

  // Seconds ang iat ng JWT, kaya ihinahambing sa seconds
  const changedAt = user.passwordChangedAt && Math.floor(user.passwordChangedAt.getTime() / 1000);
  if (changedAt && payload.iat < changedAt) {
    throw new AppError("Your password was changed. Please log in again.", 401);
  }

  req.user = toPublicUser(user);
  next();
};

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) throw new AppError("Please log in!", 401);
    if (!roles.includes(req.user.role)) {
      throw new AppError("You don't have permission to do this!", 403);
    }
    next();
  };
