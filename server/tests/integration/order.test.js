import "../helpers/order.db.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { Product } from "../../src/models/Product.js";
import { Customer } from "../../src/models/Customer.js";
import { Order } from "../../src/models/Order.js";
import { StockMovement } from "../../src/models/StockMovement.js";
import { createProduct } from "../helpers/factories.js";
import { DELIVERY_FEE } from "../../src/constants/shop.js";

const makeProduct = (stock = 5, overrides = {}) =>
  createProduct({
    isShown: true,
    variants: [{ flavor: "Dark", size: "100g", price: 150, stock }],
    ...overrides,
  });

const itemOf = (product, quantity = 1) => ({
  productId: product._id.toString(),
  variantId: product.variants[0]._id.toString(),
  quantity,
});

const orderWith = (items, overrides = {}) => ({
  customer: { name: "Juan Dela Cruz", phone: "09171234567" },
  items,
  fulfillment: "pickup",
  paymentMethod: "cash",
  ...overrides,
});

const address = { street: "123 Rizal St.", barangay: "Colongan", city: "Rosario" };

const stockOf = async (product) => (await Product.findById(product._id).lean()).variants[0].stock;

const placeOrder = (body) => request(app).post("/api/orders").send(body);

describe("POST /api/orders", () => {
  it("places an order using prices from the database", async () => {
    const product = await makeProduct(5);

    const res = await placeOrder(orderWith([{ ...itemOf(product, 2), price: 1 }])); // pinekeng presyo

    expect(res.status).toBe(201);
    expect(res.body.data.orderNumber).toMatch(/^TG-\d{6}-[A-Z2-9]{4}$/);
    expect(res.body.data.items[0].price).toBe(150); // hindi 1
    expect(res.body.data.total).toBe(300);
    expect(res.body.data.deliveryFee).toBe(0); // pickup
    expect(await stockOf(product)).toBe(3);

    const movements = await StockMovement.find().lean();
    expect(movements).toHaveLength(1);
    expect(movements[0].change).toBe(-2);
  });

  it("charges the delivery fee for small delivery orders", async () => {
    const product = await makeProduct(5);

    const res = await placeOrder(
      orderWith([itemOf(product, 1)], { fulfillment: "delivery", address }),
    );

    expect(res.status).toBe(201);
    expect(res.body.data.deliveryFee).toBe(DELIVERY_FEE);
    expect(res.body.data.total).toBe(150 + DELIVERY_FEE);
  });

  it("rolls back everything when one item is out of stock", async () => {
    const enough = await makeProduct(5);
    const notEnough = await makeProduct(1, { name: "Milk Chocolate" });

    const res = await placeOrder(orderWith([itemOf(enough, 2), itemOf(notEnough, 3)]));

    expect(res.status).toBe(409);
    expect(res.body.details.available).toBe(1);
    expect(await stockOf(enough)).toBe(5); // naibalik, hindi 3
    expect(await Order.countDocuments()).toBe(0);
    expect(await Customer.countDocuments()).toBe(0);
    expect(await StockMovement.countDocuments()).toBe(0);
  });

  it("rejects products that are hidden from the shop", async () => {
    const hidden = await makeProduct(5, { isShown: false });

    const res = await placeOrder(orderWith([itemOf(hidden, 1)]));

    expect(res.status).toBe(400);
    expect(await stockOf(hidden)).toBe(5);
  });

  it("reuses the customer for the same phone number", async () => {
    const product = await makeProduct(5);

    await placeOrder(orderWith([itemOf(product, 1)]));
    const res = await placeOrder(
      orderWith([itemOf(product, 1)], { customer: { name: "Juan", phone: "+63 917 123 4567" } }),
    );

    expect(res.status).toBe(201);
    const customers = await Customer.find().lean();
    expect(customers).toHaveLength(1);
    expect(customers[0].orderCount).toBe(2);
  });

  it("sells the last piece to only one customer", async () => {
    const product = await makeProduct(1);

    const results = await Promise.all([
      placeOrder(orderWith([itemOf(product, 1)])),
      placeOrder(
        orderWith([itemOf(product, 1)], { customer: { name: "Ben", phone: "09181234567" } }),
      ),
    ]);

    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409]);
    expect(await stockOf(product)).toBe(0); // hindi -1
  });
});
