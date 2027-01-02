import * as dashboardService from "../../services/admin/dashboard.service.js";

export const getDashboard = async (req, res) => {
  const data = await dashboardService.getDashboard();
  res.json({ data });
};
