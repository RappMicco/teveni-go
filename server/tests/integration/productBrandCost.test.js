import "../helpers/order.db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { Order } from "../../src/models/Order.js";
import { createProduct, createCategory } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

const DAY = 24 * 60 * 60 * 1000;

const makeProduct = (overrides = {}) =>
  createProduct({
    isShown: true,
    brand: "Toblerone",
    variants: [{ flavor: "Milk", size: "100 g", price: 150, cost: 110, stock: 20 }],
    ...overrides,
  });

describe("brand, cost and expiry", () => {
  it("never shows the cost to customers", async () => {
    const product = await makeProduct();

    const list = await request(app).get("/api/products");
    const one = await request(app).get(`/api/products/${product.slug}`);

    expect(list.body.data[0].brand).toBe("Toblerone");
    expect(list.body.data[0].variants[0]).not.toHaveProperty("cost");
    expect(one.body.data.variants[0]).not.toHaveProperty("cost");
    expect(one.body.data.variants[0].price).toBe(150);
  });

  it("keeps the cost in the order, but not in the customer's receipt", async () => {
    const product = await makeProduct();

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
      });

    expect(res.status).toBe(201);
    expect(res.body.data.items[0]).not.toHaveProperty("cost");
    expect(res.body.data.items[0].brand).toBe("Toblerone");

    const saved = await Order.findOne({ orderNumber: res.body.data.orderNumber }).lean();
    expect(saved.items[0].cost).toBe(110);
  });

  it("lists brands of visible products only, without duplicates", async () => {
    await makeProduct({ brand: "Toblerone" });
    await makeProduct({ brand: "Cadbury" });
    await makeProduct({ brand: "Cadbury" });
    await makeProduct({ brand: "Hidden Brand", isShown: false });
    await makeProduct({ brand: "" });

    const res = await request(app).get("/api/products/brands");

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(["Cadbury", "Toblerone"]);
  });

  it("filters products by brand, ignoring letter case", async () => {
    await makeProduct({ brand: "Toblerone" });
    await makeProduct({ brand: "Cadbury" });

    const res = await request(app).get("/api/products?brand=cadbury");

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].brand).toBe("Cadbury");
  });

  it("saves brand, cost and expiry from the admin form, and can clear the expiry", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const category = await createCategory();

    const created = await agent.post("/api/admin/products").send({
      name: "Dairy Milk",
      brand: "Cadbury",
      categoryId: category._id.toString(),
      variants: [{ flavor: "Milk", size: "165 g", price: 180, cost: 135, expiresAt: "2027-06-30" }],
    });

    expect(created.status).toBe(201);
    const variant = created.body.data.variants[0];
    expect(created.body.data.brand).toBe("Cadbury");
    expect(variant.cost).toBe(135);
    expect(variant.expiresAt.slice(0, 10)).toBe("2027-06-30");

    const updated = await agent.patch(`/api/admin/products/${created.body.data._id}`).send({
      variants: [
        { _id: variant._id, flavor: "Milk", size: "165 g", price: 185, cost: 140, expiresAt: null },
      ],
    });

    expect(updated.status).toBe(200);
    expect(updated.body.data.variants[0]).toMatchObject({ price: 185, cost: 140 });
    expect(updated.body.data.variants[0].expiresAt).toBeUndefined();
  });

  it("shows profit and expiring stock on the dashboard", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await makeProduct({
      variants: [
        {
          flavor: "Milk",
          size: "100 g",
          price: 150,
          cost: 110,
          stock: 20,
          expiresAt: new Date(Date.now() + 10 * DAY),
        },
        {
          flavor: "Dark",
          size: "100 g",
          price: 160,
          stock: 5,
          expiresAt: new Date(Date.now() - DAY),
        },
      ],
    });

    await request(app)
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
      });

    const res = await agent.get("/api/admin/dashboard");

    expect(res.body.data.sales.profitThisMonth).toBe(2 * (150 - 110));
    expect(res.body.data.stock).toMatchObject({ expiringSoon: 1, expired: 1 });
  });
});
