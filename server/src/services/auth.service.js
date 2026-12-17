import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export const AUTH_COOKIE = "tg_token";
const SALT_ROUNDS = env.NODE_ENV === "test" ? 4 : 12;
const DUMMY_HASH = await bcrypt.hash("not-a-real-password", SALT_ROUNDS);

export const hashPassword = (plain) => bcrypt.hash(plain, SALT_ROUNDS);

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: env.JWT_EXPIRES_HOURS * 60 * 60 * 1000,
  path: "/",
});

export const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

export const signToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: `${env.JWT_EXPIRES_HOURS}h`,
    },
  );

export const verifyToken = (token) => jwt.verify(token, env.JWT_SECRET);

export const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordOk || !user.isActive) {
    throw new AppError("Invalid email or password", 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  return { user: toPublicUser(user), token: signToken(user) };
};
