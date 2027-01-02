import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { ROLES } from "../../constants/roles.js";
import categoryRoutes from "./category.routes.js";
import productRoutes from "./product.routes.js";
import orderRoutes from "./order.routes.js";
import inventoryRoutes from "./inventory.routes.js";
import settingsRoutes from "./settings.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import userRoutes from "./user.routes.js";

const router = Router();

router.use(requireAuth);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/orders", orderRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/settings", settingsRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/users", userRoutes);

router.get("/ping", (req, res) => {
  res.json({ data: { message: `Hello, ${req.user.name}!`, role: req.user.role } });
});

router.get("/owner-only", requireRole(ROLES.OWNER), (req, res) => {
  res.json({ data: { message: "Owner area" } });
});

export default router;
