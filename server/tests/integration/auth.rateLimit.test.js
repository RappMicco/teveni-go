import "../helpers/db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { createUser, TEST_PASSWORD } from "../helpers/factories.js";

describe("login rate limit", () => {
  it("ignores successful logins and blocks the 6th failed attempt", async () => {
    const user = await createUser();
    const login = (password) =>
      request(app).post("/api/auth/login").send({ email: user.email, password });

    for (let i = 0; i < 5; i++) {
      expect((await login(TEST_PASSWORD)).status).toBe(200);
    }

    for (let i = 0; i < 5; i++) {
      expect((await login("wrong-password")).status).toBe(401);
    }

    expect((await login("wrong-password")).status).toBe(429);
  });
});
