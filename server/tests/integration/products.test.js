import "../helpers/db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { createProduct } from "../helpers/factories.js";

describe("public products API", () => {
  it("never shows hidden products", async () => {
    const shown = await createProduct({ name: "Dark Bar" });
    const hidden = await createProduct({ name: "Secret Bar", isShown: false });

    const list = await request(app).get("/api/products");
    const slugs = list.body.data.map((p) => p.slug);

    expect(slugs).toContain(shown.slug);
    expect(slugs).not.toContain(hidden.slug);
    expect((await request(app).get(`/api/products/${hidden.slug}`)).status).toBe(404);
  });

  it("does not expose internal fields", async () => {
    const product = await createProduct();

    const res = await request(app).get(`/api/products/${product.slug}`);

    expect(res.status).toBe(200);
    expect(res.body.data).not.toHaveProperty("lowStockAt");
    expect(res.body.data).not.toHaveProperty("isShown");
  });

  it("filters best sellers", async () => {
    await createProduct({ name: "Best Bar", isBestSeller: true });
    await createProduct({ name: "Normal Bar" });

    const res = await request(app).get("/api/products?bestSeller=true");

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].slug).toBe("best-bar");
  });
});
