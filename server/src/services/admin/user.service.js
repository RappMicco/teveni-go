import { User } from "../../models/User.js";
import { AppError } from "../../utils/AppError.js";
import { hashPassword } from "../auth.service.js";
import { ROLES } from "../../constants/roles.js";

const PUBLIC_FIELDS = "name email role isActive lastLoginAt createdAt";

export const listUsers = () => User.find().select(PUBLIC_FIELDS).sort({ createdAt: 1 }).lean();

export const createUser = async ({ name, email, role, password }) => {
  if (await User.exists({ email })) {
    throw new AppError("Invalid input!", 409, { email: ["This email is already used."] });
  }
  const user = await User.create({ name, email, role, passwordHash: await hashPassword(password) });
  return User.findById(user._id).select(PUBLIC_FIELDS).lean();
};

// Dapat laging may kahit isang aktibong owner, para hindi ma-lock out ang shop
const assertAnotherActiveOwner = async (userId) => {
  const others = await User.countDocuments({
    _id: { $ne: userId },
    role: ROLES.OWNER,
    isActive: true,
  });
  if (others === 0) {
    throw new AppError("The shop needs at least one active owner.", 409);
  }
};

export const updateUser = async (id, changes, { actorId }) => {
  const user = await User.findById(id);
  if (!user) throw new AppError("User not found.", 404);

  const isSelf = user._id.toString() === actorId;
  if (isSelf && (changes.role !== undefined || changes.isActive === false)) {
    throw new AppError("You can't change your own role or deactivate yourself.", 409);
  }

  const losesOwner =
    user.role === ROLES.OWNER &&
    user.isActive &&
    ((changes.role && changes.role !== ROLES.OWNER) || changes.isActive === false);
  if (losesOwner) await assertAnotherActiveOwner(user._id);

  user.set(changes);
  await user.save();
  return User.findById(id).select(PUBLIC_FIELDS).lean();
};

// Para sa admin na nakalimutan ang password. Nagla-logout ito sa lahat ng device niya.
export const resetPassword = async (id, password) => {
  const user = await User.findById(id);
  if (!user) throw new AppError("User not found.", 404);

  user.passwordHash = await hashPassword(password);
  user.passwordChangedAt = new Date();
  await user.save();
};
