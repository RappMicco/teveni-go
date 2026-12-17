import "../helpers/db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { User } from "../../src/models/User.js";
import { createUser, TEST_PASSWORD } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

describe("POST /api/auth/login", () => {
  it("logs in and sets an httpOnly cookie without leaking secrets", async () => {
    const user = await createUser();

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: user.email, role: ROLES.ADMIN });
    expect(res.body.data).not.toHaveProperty("passwordHash");
    expect(res.body).not.toHaveProperty("token");

    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toMatch(/^tg_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("returns the same message for a wroong password and an unknown email", async () => {
    const user = await createUser();

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "wrong-password" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "wrong-password" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });

  it("returns 400 with field details for invalid input", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "not-an-email" });

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("email");
    expect(res.body.details).toHaveProperty("password");
  });

  it("rejects a deactivated user", async () => {
    const user = await createUser({ isActive: false });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: TEST_PASSWORD });

    expect(res.status).toBe(401);
  });
});

describe("GET /api/auth/me", () => {
  it("returns 401 without a cookie", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns the logged in User", async () => {
    const { agent, user } = await loginAs(ROLES.OWNER);

    const res = await agent.get("/api/auth/me");

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(user.email);
  });

  it("rejects a fake or tampered token", async () => {
    const res = await request(app).get("/api/auth/me").set("Cookie", "tg_token=fake.token.value");

    expect(res.status).toBe(401);
  });

  it("blocks an existing session right after the user is deactivated", async () => {
    const { agent, user } = await loginAs(ROLES.ADMIN);
    await User.updateOne({ _id: user._id }, { isActive: false });

    const res = await agent.get("/api/auth/me");

    expect(res.status).toBe(401);
  });
});

describe("roles", () => {
  it("applies a role change immediately, even with an old token", async () => {
    const { agent, user } = await loginAs(ROLES.OWNER);
    expect((await agent.get("/api/admin/owner-only")).status).toBe(200);

    await User.updateOne({ _id: user._id }, { role: ROLES.ADMIN });

    expect((await agent.get("/api/admin/owner-only")).status).toBe(403);
  });
});

describe("POST /api/auth/logout", () => {
  it("ends the session", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);

    expect((await agent.post("/api/auth/logout")).status).toBe(204);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });
});
