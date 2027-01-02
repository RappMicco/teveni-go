import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { validate } from "../middleware/validate.js";
import { orderLimiter, trackLimiter } from "../middleware/rateLimit.js";
import { placeOrderSchema, trackOrderSchema } from "../validators/order.schema.js";

const router = Router();

router.post("/", orderLimiter, validate(placeOrderSchema), orderController.placeOrder);

// POST, hindi GET: para hindi mapunta ang phone number sa URL, browser history at server logs
router.post("/track", trackLimiter, validate(trackOrderSchema), orderController.trackOrder);

export default router;
