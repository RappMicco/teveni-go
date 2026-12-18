import "../helpers/db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.js";
import { createCategory, createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

const URL = "/api/admin/products";

const validBody = (categoryId) => ({
  name: "Dark Chocolate Bar",
  categoryId: categoryId.toString(),
  variants: [{ flavor: "Classic", size: "70 g", price: 150 }],
});

describe("POST /api/admin/products", () => {
  it("creates a product with a slug and zero stock", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const category = await createCategory();

    const res = await agent.post(URL).send(validBody(category._id));

    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe("dark-chocolate-bar");
    expect(res.body.data.variants[0].stock).toBe(0);
  });

  it("ignores stock sent by the client", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const category = await createCategory();
    const body = validBody(category._id);
    body.variants[0].stock = 999;

    const res = await agent.post(URL).send(body);

    expect(res.body.data.variants[0].stock).toBe(0);
  });

  it("rejects a category that does not exist", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);

    const res = await agent.post(URL).send(validBody("64b000000000000000000000"));

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("categoryId");
  });

  it("requires at least one variant", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const category = await createCategory();

    const res = await agent.post(URL).send({ ...validBody(category._id), variants: [] });

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("variants");
  });
});

describe("PATH /api/admin/products/:id", () => {
  it("changes the when the name changes", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct({ name: "Old Name" });

    const res = await agent.patch(`${URL}/${product._id}`).send({ name: "New Name" });

    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe("new-name");
  });

  it("does not reset fields that were not sent", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct({ isShown: false, isBestSeller: true });

    await agent.patch(`${URL}/${product._id}`).send({ name: "Renamed" });

    const saved = await Product.findById(product._id);
    expect(saved.isShown).toBe(false);
    expect(saved.isBestSeller).toBe(true);
  });

  it("keeps the variant id and stock when editing a variant", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();
    const variant = product.variants[0];

    const res = await agent.patch(`${URL}/${product._id}`).send({
      variants: [{ _id: variant._id.toString(), flavor: "Classic", size: "70 g", price: 175 }],
    });

    const saved = res.body.data.variants[0];
    expect(saved._id).toBe(variant._id.toString());
    expect(saved.price).toBe(175);
    expect(saved.stock).toBe(20);
  });

  it("blocs removing a variant that still has stock", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    const res = await agent.patch(`${URL}/${product._id}`).send({
      variants: [{ flavor: "Mint", size: "70 g", price: 160 }],
    });

    expect(res.status).toBe(409);
  });

  it("hides a product from public API", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    await agent.patch(`${URL}/${product._id}`).send({ isShown: false });

    expect((await request(app).get(`/api/products/${product.slug}`)).status).toBe(404);
  });

  it("rejects an empty update", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    expect((await agent.patch(`${URL}/${product._id}`).send({})).status).toBe(400);
  });
});

describe("GET /api/admin/products", () => {
  it("paginates and returns meta", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    for (let i = 0; i < 3; i++) await createProduct();

    const res = await agent.get(`${URL}?limit=2&page=2`);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it("includes hidden products and filters by status", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    await createProduct({ name: "Visible" });
    await createProduct({ name: "Secret", isShown: false });

    const all = await agent.get(URL);
    const hidden = await agent.get(`${URL}?status=hidden`);

    expect(all.body.meta.total).toBe(2);
    expect(hidden.body.data.map((p) => p.name)).toEqual(["Secret"]);
  });

  it("finds low-stock products", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    await createProduct({ name: "Plenty" });
    await createProduct({
      name: "Almost Gone",
      lowStockAt: 10,
      variants: [{ flavor: "Classic", size: "70 g", price: 150, stock: 3 }],
    });

    const res = await agent.get(`${URL}?status=low-stock`);

    expect(res.body.data.map((p) => p.name)).toEqual(["Almost Gone"]);
  });

  it("searches by name and treats symbols as text", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    await createProduct({ name: "Dark Bar" });
    await createProduct({ name: "Milk Bar" });

    const dark = await agent.get(`${URL}?q=dark`);
    const symbols = await agent.get(`${URL}?q=.*`);

    expect(dark.body.data.map((p) => p.name)).toEqual(["Dark Bar"]);
    expect(symbols.body.data).toHaveLength(0);
  });

  it("rejects an invalid status", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    expect((await agent.get(`${URL}?status=banana`)).status).toBe(400);
  });
});

describe("DELETE /api/admin/products/:id", () => {
  it("is owner-only", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    expect((await agent.delete(`${URL}/${product._id}`)).status).toBe(403);
  });

  it("lets the owner delete", async () => {
    const { agent } = await loginAs(ROLES.OWNER);
    const product = await createProduct();

    expect((await agent.delete(`${URL}/${product._id}`)).status).toBe(204);
    expect(await Product.findById(product._id)).toBeNull();
  });
});
