import { describe, it, expect } from "vitest";
import { eventsFor } from "../../../src/realtime/events.js";

const names = (list) => list.map((e) => `${e.room}:${e.event}`);

describe("eventsFor", () => {
  it("tells everyone when a product changes", () => {
    expect(names(eventsFor("PATCH", "/api/admin/products/123", 200))).toEqual([
      "public:catalog:changed",
    ]);
  });

  it("tells admins about a new order, and everyone that stock changed", () => {
    expect(names(eventsFor("POST", "/api/orders", 201))).toEqual([
      "admins:orders:changed",
      "admins:orders:new",
      "public:catalog:changed",
    ]);
  });

  it("sends nothing for reads, failed requests, or order tracking", () => {
    expect(eventsFor("GET", "/api/admin/products", 200)).toEqual([]);
    expect(eventsFor("PATCH", "/api/admin/products/123", 400)).toEqual([]);
    expect(eventsFor("POST", "/api/orders/track", 200)).toEqual([]);
    expect(eventsFor("POST", "/api/auth/login", 200)).toEqual([]);
  });

  it("keeps user changes inside the admins room", () => {
    expect(names(eventsFor("PATCH", "/api/admin/users/1", 200))).toEqual(["admins:users:changed"]);
  });
});
