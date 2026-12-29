import "../helpers/order.db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.js";
import { Order } from "../../src/models/Order.js";
import { StockMovement } from "../../src/models/StockMovement.js";
import { createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

const makeProduct = (stock = 10) =>
  createProduct({
    isShown: true,
    variants: [{ flavor: "Dark", size: "100g", price: 150, stock }],
  });

// Gumagawa ng order gamit ang TOTOONG checkout, para tunay na nababawasan ang stock
const placeOrder = async (product, overrides = {}) => {
  const res = await request(app)
    .post("/api/orders")
    .send({
      customer: { name: "Juan Dela Cruz", phone: "09171234567" },
      items: [
        {
          productId: product._id.toString(),
          variantId: product.variants[0]._id.toString(),
          quantity: 2,
        },
      ],
      fulfillment: "pickup",
      paymentMethod: "cash",
      ...overrides,
    });
  expect(res.status).toBe(201);
  return Order.findOne({ orderNumber: res.body.data.orderNumber }).lean();
};

const gcash = { paymentMethod: "gcash", gcashReference: "1234567890123" };

const stockOf = async (product) => (await Product.findById(product._id).lean()).variants[0].stock;

const setStatus = (agent, order, status, note) =>
  agent.patch(`/api/admin/orders/${order._id}/status`).send({ status, note });

const setPayment = (agent, order, paymentStatus) =>
  agent.patch(`/api/admin/orders/${order._id}/payment`).send({ paymentStatus });

describe("GET /api/admin/orders", () => {
  it("requires login", async () => {
    const res = await request(app).get("/api/admin/orders");
    expect(res.status).toBe(401);
  });

  it("filters by status and searches by order number", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct();
    const first = await placeOrder(product);
    const second = await placeOrder(product, {
      customer: { name: "Ana", phone: "09181234567" },
    });

    await setStatus(agent, first, "confirmed");

    const byStatus = await agent.get("/api/admin/orders?status=confirmed");
    expect(byStatus.body.data).toHaveLength(1);
    expect(byStatus.body.data[0].orderNumber).toBe(first.orderNumber);

    const bySearch = await agent.get(`/api/admin/orders?q=${second.orderNumber}`);
    expect(bySearch.body.data).toHaveLength(1);
    expect(bySearch.body.meta.total).toBe(1);
  });
});

describe("PATCH /api/admin/orders/:id/status", () => {
  it("does not allow skipping steps", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const order = await placeOrder(await makeProduct());

    const res = await setStatus(agent, order, "delivered");

    expect(res.status).toBe(409);
    expect(res.body.details.allowed).toContain("confirmed");
  });

  it("requires a verified GCash payment before confirming", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const order = await placeOrder(await makeProduct(), gcash);

    expect((await setStatus(agent, order, "confirmed")).status).toBe(409);
    expect((await setPayment(agent, order, "paid")).status).toBe(200);
    expect((await setStatus(agent, order, "confirmed")).status).toBe(200);
  });

  it("requires a reason for cancelling", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const order = await placeOrder(await makeProduct());

    const res = await setStatus(agent, order, "cancelled");

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("note");
  });

  it("returns the stock when an order is cancelled", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(10);
    const order = await placeOrder(product); // 10 → 8

    const res = await setStatus(agent, order, "cancelled", "Customer changed their mind");

    expect(res.status).toBe(200);
    expect(await stockOf(product)).toBe(10);

    const movement = await StockMovement.findOne({ reason: "cancel" }).lean();
    expect(movement.change).toBe(2);
    expect(movement.userId).toBeDefined();

    const last = res.body.data.statusHistory.at(-1);
    expect(last).toMatchObject({ status: "cancelled", note: "Customer changed their mind" });
  });

  it("cancels only once when two admins click at the same time", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(10);
    const order = await placeOrder(product); // 10 → 8

    const results = await Promise.all([
      setStatus(agent, order, "cancelled", "Duplicate order"),
      setStatus(agent, order, "cancelled", "Duplicate order"),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await stockOf(product)).toBe(10); // hindi 12
    expect(await StockMovement.countDocuments({ reason: "cancel" })).toBe(1);
  });

  it("marks a cash order as paid when it is delivered", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const order = await placeOrder(await makeProduct());

    await setStatus(agent, order, "confirmed");
    await setStatus(agent, order, "shipped");
    const res = await setStatus(agent, order, "delivered");

    expect(res.status).toBe(200);
    expect(res.body.data.paymentStatus).toBe("paid");
  });
});

describe("PATCH /api/admin/orders/:id/payment", () => {
  it("lets only the owner refund a cancelled order", async () => {
    const { agent: admin } = await loginAs(ROLES.ADMIN);
    const { agent: owner } = await loginAs(ROLES.OWNER);
    const order = await placeOrder(await makeProduct(), gcash);

    await setPayment(admin, order, "paid");
    expect((await setPayment(owner, order, "refunded")).status).toBe(409); // hindi pa cancelled

    await setStatus(admin, order, "cancelled", "Out of delivery area");
    expect((await setPayment(admin, order, "refunded")).status).toBe(403); // admin lang
    expect((await setPayment(owner, order, "refunded")).status).toBe(200);
  });
});
