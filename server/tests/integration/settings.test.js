import "../helpers/order.db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";
import { DELIVERY_FEE } from "../../src/constants/shop.js";

describe("GET /api/settings", () => {
  it("returns the defaults before anything is saved", async () => {
    const res = await request(app).get("/api/settings");

    expect(res.status).toBe(200);
    expect(res.body.data.deliveryFee).toBe(DELIVERY_FEE);
    expect(res.body.data.hero.title).toBeTruthy();
    expect(res.body.data.gcash.qrUrl).toBeNull();
  });
});

describe("PATCH /api/admin/settings", () => {
  it("lets only the owner change settings", async () => {
    const { agent: admin } = await loginAs(ROLES.ADMIN);

    const res = await admin.patch("/api/admin/settings").send({ deliveryFee: 80 });

    expect(res.status).toBe(403);
  });

  it("updates one nested field without erasing the others", async () => {
    const { agent: owner } = await loginAs(ROLES.OWNER);

    await owner
      .patch("/api/admin/settings")
      .send({ gcash: { name: "Rapp R.", number: "09171234567" } });
    const res = await owner.patch("/api/admin/settings").send({ gcash: { name: "Teveni Go" } });

    expect(res.status).toBe(200);
    expect(res.body.data.gcash).toMatchObject({ name: "Teveni Go", number: "09171234567" });

    const pub = await request(app).get("/api/settings");
    expect(pub.body.data.gcash).toMatchObject({ name: "Teveni Go", number: "09171234567" });
  });

  it("rejects an invalid GCash number", async () => {
    const { agent: owner } = await loginAs(ROLES.OWNER);

    const res = await owner.patch("/api/admin/settings").send({ gcash: { number: "12345" } });

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("gcash");
  });

  it("uses the saved delivery fee for new orders", async () => {
    const { agent: owner } = await loginAs(ROLES.OWNER);
    await owner.patch("/api/admin/settings").send({ deliveryFee: 80, freeDeliveryMin: null });

    const product = await createProduct({
      isShown: true,
      variants: [{ flavor: "Dark", size: "70g", price: 150, stock: 50 }],
    });

    const res = await request(app)
      .post("/api/orders")
      .send({
        customer: { name: "Juan Dela Cruz", phone: "09171234567" },
        items: [
          {
            productId: product._id.toString(),
            variantId: product.variants[0]._id.toString(),
            quantity: 10, // ₱1,500: dati libre ang delivery, ngayon hindi na (freeDeliveryMin: null)
          },
        ],
        fulfillment: "delivery",
        address: { street: "123 Rizal St.", barangay: "Colongan", city: "Rosario" },
        paymentMethod: "cash",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.deliveryFee).toBe(80);
    expect(res.body.data.total).toBe(1500 + 80);
  });
});
