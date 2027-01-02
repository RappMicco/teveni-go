import { Router } from "express";
import * as userController from "../../controllers/admin/user.controller.js";
import { validate } from "../../middleware/validate.js";
import { requireRole } from "../../middleware/auth.js";
import {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
} from "../../validators/user.schema.js";
import { ROLES } from "../../constants/roles.js";

const router = Router();

// Owner lang ang makakapamahala ng mga account
router.use(requireRole(ROLES.OWNER));

router.get("/", userController.list);
router.post("/", validate(createUserSchema), userController.create);
router.patch("/:id", validate(updateUserSchema), userController.update);
router.put("/:id/password", validate(resetPasswordSchema), userController.resetPassword);

export default router;
