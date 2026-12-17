import request from "supertest";
import app from "../../src/app.js";
import { createUser, TEST_PASSWORD } from "./factories.js";

export const loginAs = async (role, overrides = {}) => {
  const user = await createUser({ role, ...overrides });
  const agent = request.agent(app);

  const res = await agent
    .post("/api/auth/login")
    .send({ email: user.email, password: TEST_PASSWORD });

  if (res.status !== 200) throw new Error(`loginAs(${role}) failed with ${res.status}`);
  return { agent, user };
};
