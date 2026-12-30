import { Router } from "express";
import * as inventoryController from "../../controllers/admin/inventory.controller.js";
import { validate } from "../../middleware/validate.js";
import {
  listInventoryQuerySchema,
  stockMovementSchema,
  movementHistoryQuerySchema,
} from "../../validators/inventory.schema.js";

const router = Router();

router.get("/", validate(listInventoryQuerySchema, "query"), inventoryController.list);
router.post("/movements", validate(stockMovementSchema), inventoryController.recordMovement);
router.get(
  "/:productId/variants/:variantId/movements",
  validate(movementHistoryQuerySchema, "query"),
  inventoryController.history,
);

export default router;
