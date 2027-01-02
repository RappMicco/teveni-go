import "../helpers/db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { loginAs } from "../helpers/auth.js";
import { createUser, TEST_PASSWORD } from "../helpers/factories.js";
import { ROLES } from "../../src/constants/roles.js";

const NEW_PASSWORD = "a-brand-new-password";

describe("/api/admin/users", () => {
  it("is for the owner only", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const res = await agent.get("/api/admin/users");
    expect(res.status).toBe(403);
  });

  it("creates an admin account that can log in", async () => {
    const { agent: owner } = await loginAs(ROLES.OWNER);

    const res = await owner.post("/api/admin/users").send({
      name: "Shop Admin",
      email: "Admin@Example.com",
      role: "admin",
      password: NEW_PASSWORD,
    });

    expect(res.status).toBe(201);
    expect(res.body.data).not.toHaveProperty("passwordHash");

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@example.com", password: NEW_PASSWORD });
    expect(login.status).toBe(200);
  });

  it("rejects a duplicate email", async () => {
    const { agent: owner, user } = await loginAs(ROLES.OWNER);

    const res = await owner
      .post("/api/admin/users")
      .send({ name: "Copy", email: user.email, role: "admin", password: NEW_PASSWORD });

    expect(res.status).toBe(409);
    expect(res.body.details).toHaveProperty("email");
  });

  it("blocks a deactivated admin right away", async () => {
    const { agent: owner } = await loginAs(ROLES.OWNER);
    const { agent: admin, user } = await loginAs(ROLES.ADMIN);

    await owner.patch(`/api/admin/users/${user._id}`).send({ isActive: false });

    const res = await admin.get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("does not let the owner lock themselves out", async () => {
    const { agent: owner, user } = await loginAs(ROLES.OWNER);

    const res = await owner.patch(`/api/admin/users/${user._id}`).send({ isActive: false });

    expect(res.status).toBe(409);
  });

  it("keeps at least one active owner", async () => {
    const { agent: owner } = await loginAs(ROLES.OWNER);
    const other = await createUser({ role: ROLES.OWNER });

    // May isa pang owner (ikaw), kaya puwede
    const ok = await owner.patch(`/api/admin/users/${other._id}`).send({ role: "admin" });
    expect(ok.status).toBe(200);
  });
});

describe("PATCH /api/auth/password", () => {
  it("changes the password and keeps this device logged in", async () => {
    const { agent, user } = await loginAs(ROLES.ADMIN);

    const res = await agent
      .patch("/api/auth/password")
      .send({ currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD });

    expect(res.status).toBe(204);
    expect((await agent.get("/api/auth/me")).status).toBe(200);

    const oldLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: TEST_PASSWORD });
    expect(oldLogin.status).toBe(401);
  });

  it("logs out other devices", async () => {
    const { agent: first, user } = await loginAs(ROLES.ADMIN);

    // Pangalawang device, parehong account
    const second = request.agent(app);
    await second.post("/api/auth/login").send({ email: user.email, password: TEST_PASSWORD });

    // Maghintay ng isang segundo: seconds ang sukat ng oras sa JWT
    await new Promise((r) => setTimeout(r, 1100));
    await first
      .patch("/api/auth/password")
      .send({ currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD });

    expect((await second.get("/api/auth/me")).status).toBe(401);
  });

  it("rejects a wrong current password", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);

    const res = await agent
      .patch("/api/auth/password")
      .send({ currentPassword: "wrong-password", newPassword: NEW_PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("currentPassword");
  });
});
