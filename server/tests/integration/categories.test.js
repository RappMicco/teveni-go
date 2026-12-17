import "../helpers/db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { createCategory, createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

describe("categories", () => {
  it("requires login to create", async () => {
    const res = await request(app).post("/api/admin/categories").send({ name: "Gift Boxes" });
    expect(res.status).toBe(401);
  });

  it("creates a category with a slug and ignores fields the client shoult not set", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);

    const res = await agent
      .post("/api/admin/categories")
      .send({ name: "Gift Boxes", slug: "hacked" });

    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe("gift-boxes");
  });

  it("rejects a duplicate name wiht 409", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    await createCategory({ name: "Gift Boxes" });

    const res = await agent.post("/api/admin/categories").send({ name: "gift   boxes" });

    expect(res.status).toBe(409);
  });

  it("only lets owner delete", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const category = await createCategory();

    const res = await agent.delete(`/api/admin/categories/${category._id}`);

    expect(res.status).toBe(403);
  });

  it("blocks deleting a category that still has products", async () => {
    const { agent } = await loginAs(ROLES.OWNER);
    const category = await createCategory();
    await createProduct({ categoryId: category._id });

    const res = await agent.delete(`/api/admin/categories/${category._id}`);

    expect(res.status).toBe(409);
  });

  it("lets the owner delete an unused category", async () => {
    const { agent } = await loginAs(ROLES.OWNER);
    const category = await createCategory();

    expect((await agent.delete(`/api/admin/categories/${category._id}`)).status).toBe(204);
    expect((await request(app).get("/api/categories")).body.data).toHaveLength(0);
  });
});
