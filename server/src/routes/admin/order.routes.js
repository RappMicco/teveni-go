import { Router } from "express";
import * as orderController from "../../controllers/admin/order.controller.js";
import { validate } from "../../middleware/validate.js";
import {
  listOrdersQuerySchema,
  updateOrderStatusSchema,
  updatePaymentSchema,
} from "../../validators/order.schema.js";

const router = Router();

router.get("/", validate(listOrdersQuerySchema, "query"), orderController.list);
router.get("/:id", orderController.get);
router.patch("/:id/status", validate(updateOrderStatusSchema), orderController.updateStatus);
router.patch("/:id/payment", validate(updatePaymentSchema), orderController.updatePayment);

export default router;
