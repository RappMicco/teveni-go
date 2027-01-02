import "../helpers/order.db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { Order } from "../../src/models/Order.js";
import { createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

const placeOrder = async (product, quantity, overrides = {}) => {
  const res = await request(app)
    .post("/api/orders")
    .send({
      customer: { name: "Juan Dela Cruz", phone: "09171234567" },
      items: [
        {
          productId: product._id.toString(),
          variantId: product.variants[0]._id.toString(),
          quantity,
        },
      ],
      fulfillment: "pickup",
      paymentMethod: "cash",
      ...overrides,
    });
  expect(res.status).toBe(201);
  return Order.findOne({ orderNumber: res.body.data.orderNumber }).lean();
};

describe("GET /api/admin/dashboard", () => {
  it("requires login", async () => {
    const res = await request(app).get("/api/admin/dashboard");
    expect(res.status).toBe(401);
  });

  it("summarizes sales, orders, stock and best sellers", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const dark = await createProduct({
      name: "Dark Bar",
      lowStockAt: 10,
      variants: [{ flavor: "Dark", size: "70g", price: 100, stock: 20 }],
    });
    const milk = await createProduct({
      name: "Milk Bar",
      lowStockAt: 10,
      variants: [{ flavor: "Milk", size: "70g", price: 50, stock: 3 }],
    });

    await placeOrder(dark, 3); // ₱300
    await placeOrder(milk, 1, { paymentMethod: "gcash", gcashReference: "1234567890123" }); // ₱50
    const cancelled = await placeOrder(dark, 1); // ₱100, ika-cancel
    await agent
      .patch(`/api/admin/orders/${cancelled._id}/status`)
      .send({ status: "cancelled", note: "Test" });

    const res = await agent.get("/api/admin/dashboard");
    const d = res.body.data;

    expect(res.status).toBe(200);
    expect(d.sales.today).toEqual({ total: 350, orders: 2 }); // hindi kasama ang cancelled
    expect(d.orders).toMatchObject({ pending: 2, gcashToVerify: 1 });
    expect(d.stock).toMatchObject({ low: 1, out: 0 }); // milk: 3 − 1 = 2, mababa sa 10
    expect(d.bestSellers[0]).toMatchObject({ name: "Dark Bar", quantity: 3, revenue: 300 });
    expect(d.salesByDay).toHaveLength(7);
    expect(d.salesByDay.at(-1).total).toBe(350);
    expect(d.recentOrders).toHaveLength(3);
  });
});
