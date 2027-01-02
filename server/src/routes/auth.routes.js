import { Router } from "express";
import { login, logout, me, changePassword } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.js";
import { loginLimiter } from "../middleware/rateLimit.js";
import { requireAuth } from "../middleware/auth.js";
import { loginSchema } from "../validators/auth.schema.js";
import { changePasswordSchema } from "../validators/user.schema.js";

const router = Router();

router.post("/login", loginLimiter, validate(loginSchema), login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);
router.patch("/password", requireAuth, validate(changePasswordSchema), changePassword);

export default router;
