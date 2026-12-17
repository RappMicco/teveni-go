import { Router } from "express";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../controllers/category.controller.js";
import { validate } from "../../middleware/validate.js";
import { requireRole } from "../../middleware/auth.js";
import { categorySchema } from "../../validators/category.schema.js";
import { ROLES } from "../../constants/roles.js";

const router = Router();

router.post("/", validate(categorySchema), createCategory);
router.patch("/:id", validate(categorySchema), updateCategory);
router.delete("/:id", requireRole(ROLES.OWNER), deleteCategory);

export default router;
