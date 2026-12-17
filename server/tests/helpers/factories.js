import { User } from "../../src/models/User.js";
import { Category } from "../../src/models/Category.js";
import { Product } from "../../src/models/Product.js";
import { hashPassword } from "../../src/services/auth.service";
import { slugify } from "../../src/utils/slugify.js";
import { ROLES } from "../../src/constants/roles.js";

export const TEST_PASSWORD = "correct-horse-battery";

let counter = 0;
const unique = () => `${Date.now()}-${++counter}`;

export const createUser = async (overrides = {}) => {
  const { password = TEST_PASSWORD, ...rest } = overrides;
  return User.create({
    name: "Test User",
    email: `user-${unique()}@example.com`,
    role: ROLES.ADMIN,
    passwordHash: await hashPassword(password),
    ...rest,
  });
};

export const createCategory = (overrides = {}) => {
  const name = overrides.name ?? `Category ${unique()}`;
  return Category.create({ name, slug: slugify(name), ...overrides });
};

export const createProduct = async (overrides = {}) => {
  const categoryId = overrides.categoryId ?? (await createCategory())._id;
  const name = overrides.name ?? `Product ${unique()}`;
  return Product.create({
    categoryId,
    name,
    slug: slugify(name),
    variants: [{ flavor: "Classic", size: "70 g", price: 150, stock: 20 }],
    ...overrides,
  });
};
