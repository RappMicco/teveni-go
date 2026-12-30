import * as inventoryService from "../../services/admin/inventory.service.js";

export const list = async (req, res) => {
  const result = await inventoryService.listInventory(req.validated.query);
  res.json(result);
};

export const recordMovement = async (req, res) => {
  const result = await inventoryService.recordMovement(req.body, { userId: req.user.id });
  res.status(201).json({ data: result });
};

export const history = async (req, res) => {
  const { productId, variantId } = req.params;
  const result = await inventoryService.getMovementHistory(
    productId,
    variantId,
    req.validated.query,
  );
  res.json(result);
};
