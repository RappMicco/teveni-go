import * as categoryService from "../services/category.service.js";

export const listCategories = async (req, res) => {
  const categories = await categoryService.listCategories();
  res.json({ data: categories });
};

export const createCategory = async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({ data: category });
};

export const updateCategory = async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  res.json({ data: category });
};

export const deleteCategory = async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  res.status(204).end();
};
