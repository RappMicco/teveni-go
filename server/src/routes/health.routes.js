import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  // "ip": ang IP na nakikita ng server. Dapat ito ang totoong IP mo (pang-check ng TRUST_PROXY).
  res.json({ status: "ok", time: new Date().toISOString(), ip: req.ip });
});

export default router;
