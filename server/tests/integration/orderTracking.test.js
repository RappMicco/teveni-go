import "../helpers/order.db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { Order } from "../../src/models/Order.js";
import { createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

const PHONE = "09171234567";

const placeOrder = async (overrides = {}) => {
  const product = await createProduct({
    isShown: true,
    variants: [{ flavor: "Dark", size: "70g", price: 150, stock: 10 }],
  });

  const res = await request(app)
    .post("/api/orders")
    .send({
      customer: { name: "Juan Dela Cruz", phone: PHONE },
      items: [
        {
          productId: product._id.toString(),
          variantId: product.variants[0]._id.toString(),
          quantity: 2,
        },
      ],
      fulfillment: "delivery",
      address: { street: "123 Rizal St.", barangay: "Colongan", city: "Rosario" },
      paymentMethod: "gcash",
      gcashReference: "1234567890123",
      ...overrides,
    });

  expect(res.status).toBe(201);
  return res.body.data;
};

const track = (body) => request(app).post("/api/orders/track").send(body);

describe("POST /api/orders/track", () => {
  it("finds the order with the order number and phone number", async () => {
    const { orderNumber } = await placeOrder();

    const res = await track({ orderNumber, phone: PHONE });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      orderNumber,
      status: "pending",
      customerName: "Juan",
      deliveryArea: "Colongan, Rosario",
      total: 350,
      paymentStatus: "unpaid",
    });
    expect(res.body.data.timeline).toHaveLength(1);
    expect(res.body.data.timeline[0].at).toBeTruthy();
  });

  it("does not show private details", async () => {
    const { orderNumber } = await placeOrder();

    const res = await track({ orderNumber, phone: PHONE });
    const text = JSON.stringify(res.body);

    expect(text).not.toContain(PHONE);
    expect(text).not.toContain("123 Rizal St.");
    expect(text).not.toContain("1234567890123"); // GCash reference
    expect(text).not.toContain("Dela Cruz");
    expect(res.body.data).not.toHaveProperty("customerId");
    expect(res.body.data).not.toHaveProperty("statusHistory");
  });

  it("accepts the phone in +63 format and a lowercase order number", async () => {
    const { orderNumber } = await placeOrder();

    const res = await track({
      orderNumber: ` ${orderNumber.toLowerCase()} `,
      phone: "+63 917 123 4567",
    });

    expect(res.status).toBe(200);
  });

  it("gives the same answer for a wrong phone and an unknown order number", async () => {
    const { orderNumber } = await placeOrder();

    const wrongPhone = await track({ orderNumber, phone: "09999999999" });
    const unknown = await track({ orderNumber: "TG-010101-AAAA", phone: PHONE });

    expect(wrongPhone.status).toBe(404);
    expect(unknown.status).toBe(404);
    expect(wrongPhone.body).toEqual(unknown.body); // walang palatandaan kung alin ang mali
  });

  it("rejects badly formatted input", async () => {
    const res = await track({ orderNumber: "12345", phone: "abc" });

    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("orderNumber");
    expect(res.body.details).toHaveProperty("phone");
  });

  it("shows each status change, but not who made it or why", async () => {
    const { orderNumber } = await placeOrder();
    const { agent } = await loginAs(ROLES.ADMIN);
    const order = await Order.findOne({ orderNumber }).lean();

    await agent.patch(`/api/admin/orders/${order._id}/status`).send({
      status: "cancelled",
      note: "Customer is rude", // internal note: hindi dapat makita ng customer
    });

    const res = await track({ orderNumber, phone: PHONE });

    expect(res.body.data.status).toBe("cancelled");
    expect(res.body.data.timeline.map((t) => t.status)).toEqual(["pending", "cancelled"]);
    expect(res.body.data.timeline.every((t) => t.at)).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain("Customer is rude");
  });
});
