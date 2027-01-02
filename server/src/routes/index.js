import { Router } from "express";
import healthRoutes from "./health.routes.js";
import productRoutes from "./product.routes.js";
import authRoutes from "./auth.routes.js";
import adminRoutes from "./admin/index.js";
import categoryRoutes from "./category.routes.js";
import orderRoutes from "./order.routes.js";
import settingsRoutes from "./settings.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/products", productRoutes);
router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/categories", categoryRoutes);
router.use("/orders", orderRoutes);
router.use("/settings", settingsRoutes);

export default router;
