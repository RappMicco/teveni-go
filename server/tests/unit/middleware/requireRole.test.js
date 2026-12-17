import { describe, it, expect, vi } from "vitest";
import { requireRole } from "../../../src/middleware/auth.js";
import { ROLES } from "../../../src/constants/roles.js";

const run = (user) => {
  const req = { user };
  const next = vi.fn();
  requireRole(ROLES.OWNER)(req, {}, next);
  return next;
};

describe("requireRole", () => {
  it("lets an owner through", () => {
    expect(run({ role: ROLES.OWNER })).toHaveBeenCalledOnce();
  });

  it("throws 403 for an admin", () => {
    expect(() => run({ role: ROLES.ADMIN })).toThrow(expect.objectContaining({ statusCode: 403 }));
  });

  it("throws 401 when nobody is logged in", () => {
    expect(() => run(undefined)).toThrow(expect.objectContaining({ statusCode: 401 }));
  });
});
