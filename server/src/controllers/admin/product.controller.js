import * as productService from "../../services/admin/product.service.js";

export const listProducts = async (req, res) => {
  const { items, meta } = await productService.listProducts(req.validated.query);
  res.json({ data: items, meta });
};

export const getProduct = async (req, res) => {
  const product = await productService.getProduct(req.params.id);
  res.json({ data: product });
};

export const createProduct = async (req, res) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({ data: product });
};

export const updateProduct = async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.json({ data: product });
};

export const deleteProduct = async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.status(204).end();
};

export const addPhotos = async (req, res) => {
  const product = await productService.addPhotos(req.params.id, req.files);
  res.status(201).json({ data: product });
};

export const removePhoto = async (req, res) => {
  const product = await productService.removePhoto(req.params.id, req.params.photoId);
  res.json({ data: product });
};
