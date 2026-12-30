import "../helpers/order.db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.js";
import { StockMovement } from "../../src/models/StockMovement.js";
import { createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

const makeProduct = (stock = 0, overrides = {}) =>
  createProduct({
    variants: [{ flavor: "Dark", size: "70g", price: 150, stock }],
    ...overrides,
  });

const target = (product, i = 0) => ({
  productId: product._id.toString(),
  variantId: product.variants[i]._id.toString(),
});

const stockOf = async (product, i = 0) =>
  (await Product.findById(product._id).lean()).variants[i].stock;

const move = (agent, body) => agent.post("/api/admin/inventory/movements").send(body);

describe("POST /api/admin/inventory/movements", () => {
  it("requires login", async () => {
    const product = await makeProduct();
    const res = await request(app)
      .post("/api/admin/inventory/movements")
      .send({ reason: "restock", ...target(product), quantity: 5 });
    expect(res.status).toBe(401);
  });

  it("restocks a variant and records who did it", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(0);

    const res = await move(agent, { reason: "restock", ...target(product), quantity: 20 });

    expect(res.status).toBe(201);
    expect(res.body.data.stock).toBe(20);
    expect(await stockOf(product)).toBe(20);

    const movement = await StockMovement.findOne().lean();
    expect(movement).toMatchObject({ reason: "restock", change: 20 });
    expect(movement.userId).toBeDefined();
  });

  it("removes stock with an adjustment", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(5);

    const res = await move(agent, {
      reason: "adjustment",
      ...target(product),
      change: -2,
      note: "Melted during delivery",
    });

    expect(res.status).toBe(201);
    expect(await stockOf(product)).toBe(3);
  });

  it("requires a note for adjustments", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(5);

    const res = await move(agent, { reason: "adjustment", ...target(product), change: -1 });

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("note");
  });

  it("does not let stock go below zero", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(3);

    const res = await move(agent, {
      reason: "adjustment",
      ...target(product),
      change: -5,
      note: "Expired",
    });

    expect(res.status).toBe(409);
    expect(res.body.details.available).toBe(3);
    expect(await stockOf(product)).toBe(3);
    expect(await StockMovement.countDocuments()).toBe(0); // walang naiwang record
  });

  it("does not accept system-only reasons", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(5);

    const res = await move(agent, { reason: "order", ...target(product), change: -1 });

    expect(res.status).toBe(400);
    expect(await stockOf(product)).toBe(5);
  });
});

describe("GET /api/admin/inventory", () => {
  it("lists low and out-of-stock variants", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    await createProduct({
      lowStockAt: 10,
      variants: [
        { flavor: "Dark", size: "70g", price: 150, stock: 0 },
        { flavor: "Dark", size: "150g", price: 280, stock: 3 },
        { flavor: "Milk", size: "70g", price: 140, stock: 50 },
      ],
    });

    const out = await agent.get("/api/admin/inventory?status=out");
    expect(out.body.data).toHaveLength(1);
    expect(out.body.data[0].size).toBe("70g");

    const low = await agent.get("/api/admin/inventory?status=low");
    expect(low.body.data).toHaveLength(1);
    expect(low.body.data[0].stock).toBe(3);

    const all = await agent.get("/api/admin/inventory");
    expect(all.body.meta.total).toBe(3);
    expect(all.body.data.map((v) => v.stock)).toEqual([0, 3, 50]); // pinakakaunti muna
  });
});

describe("GET /api/admin/inventory/:productId/variants/:variantId/movements", () => {
  it("shows the history newest first, with who made each change", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct(0);
    const { productId, variantId } = target(product);

    await move(agent, { reason: "restock", productId, variantId, quantity: 10 });
    await move(agent, { reason: "adjustment", productId, variantId, change: -1, note: "Sample" });

    const res = await agent.get(
      `/api/admin/inventory/${productId}/variants/${variantId}/movements`,
    );

    expect(res.status).toBe(200);
    expect(res.body.variant.stock).toBe(9);
    expect(res.body.data.map((m) => m.reason)).toEqual(["adjustment", "restock"]);
    expect(res.body.data[0].userId.name).toBeDefined();
  });
});
