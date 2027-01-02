import { Router } from "express";
import * as settingsController from "../../controllers/settings.controller.js";
import { validate } from "../../middleware/validate.js";
import { requireRole } from "../../middleware/auth.js";
import { uploadSingleImage } from "../../middleware/upload.js";
import { updateSettingsSchema } from "../../validators/settings.schema.js";
import { ROLES } from "../../constants/roles.js";

const router = Router();

// Nakikita ng lahat ng admin, pero ang OWNER lang ang makakapagbago
router.get("/", settingsController.getSettings);
router.patch(
  "/",
  requireRole(ROLES.OWNER),
  validate(updateSettingsSchema),
  settingsController.updateSettings,
);
router.post(
  "/images/:name",
  requireRole(ROLES.OWNER),
  uploadSingleImage,
  settingsController.setImage,
);
router.delete("/images/:name", requireRole(ROLES.OWNER), settingsController.removeImage);

export default router;
