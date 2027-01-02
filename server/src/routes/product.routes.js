import { Router } from "express";
import { listProducts, getProductBySlug, listBrands } from "../controllers/product.controller.js";
import { validate } from "../middleware/validate.js";
import { publicProductsQuerySchema } from "../validators/product.schema.js";

const router = Router();

router.get("/", validate(publicProductsQuerySchema, "query"), listProducts);
// Dapat NAUNA ito sa "/:slug", kung hindi ay ituturing na slug ang salitang "brands"
router.get("/brands", listBrands);
router.get("/:slug", getProductBySlug);

export default router;
