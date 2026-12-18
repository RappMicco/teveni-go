import Router from "express";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../../controllers/admin/product.controller.js";
import { validate } from "../../middleware/validate.js";
import { requireRole } from "../../middleware/auth.js";
import {
  createProductSchema,
  updateProdudctSchema,
  listProductsQuerySchema,
} from "../../validators/product.schema.js";
import { ROLES } from "../../constants/roles.js";

const router = Router();

router.get("/", validate(listProductsQuerySchema, "query"), listProducts);
router.get("/:id", getProduct);
router.post("/", validate(createProductSchema), createProduct);
router.patch("/:id", validate(updateProdudctSchema), updateProduct);
router.delete("/:id", requireRole(ROLES.OWNER), deleteProduct);

export default router;
