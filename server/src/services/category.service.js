import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

export const listCategories = () => Category.find().sort({ name: 1 }).lean();

export const createCategory = ({ name }) => Category.create({ name, slug: slugify(name) });

export const updateCategory = async (id, { name }) => {
  const category = await Category.findByIdAndUpdate(
    id,
    { name, slug: slugify(name) },
    { returnDocument: "after", runValidators: true },
  );

  if (!category) throw new AppError("Category not found.", 404);
  return category;
};

export const deleteCategory = async (id) => {
  const productCount = await Product.countDocuments({ categoryId: id });

  if (productCount > 0) {
    throw new AppError(
      `
                Cannot delete: ${productCount} product(s) still use this category. Move them first.
            `,
      409,
    );
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Category not found.", 404);
};
