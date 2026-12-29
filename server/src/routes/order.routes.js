import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { validate } from "../middleware/validate.js";
import { orderLimiter } from "../middleware/rateLimit.js";
import { placeOrderSchema } from "../validators/order.schema.js";

const router = Router();

router.post("/", orderLimiter, validate(placeOrderSchema), orderController.placeOrder);

export default router;
