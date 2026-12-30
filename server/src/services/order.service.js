import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { StockMovement } from "../models/StockMovement.js";
import { STOCK_REASONS } from "../constants/stock.js";
import { AppError } from "../utils/AppError.js";
import { generateOrderNumber } from "../utils/orderNumber.js";
import { FULFILLMENT, PAYMENT_METHOD, ORDER_STATUS } from "../constants/orders.js";
import { DELIVERY_FEE, FREE_DELIVERY_MIN } from "../constants/shop.js";

const computeDeliveryFee = (fulfillment, subtotal) => {
  if (fulfillment === FULFILLMENT.PICKUP) return 0;
  if (FREE_DELIVERY_MIN !== null && subtotal >= FREE_DELIVERY_MIN) return 0;
  return DELIVERY_FEE;
};

const explainReserveFailure = async ({ productId, variantId, quantity }, session) => {
  const product = await Product.findById(productId).session(session).lean();

  if (!product || !product.isShown) {
    return new AppError("A product in your order is  no longer available.", 400, { productId });
  }

  const variant = product.variants.find((v) => v._id.equals(variantId));

  if (!variant) {
    return new AppError(`"${product.name}" no longer has that option.`, 400, {
      productId,
      variantId,
    });
  }

  return new AppError(`Not enough stock for "${product.name}". Only ${variant.stock} left.`, 409, {
    productId,
    variantId,
    available: variant.stock,
    requested: quantity,
  });
};

const reserveItem = async (item, session) => {
  const product = await Product.findOneAndUpdate(
    {
      _id: item.productId,
      isShown: true,
      variants: { $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } } },
    },
    { $inc: { "variants.$.stock": -item.quantity } },
    { session, returnDocument: "after" },
  );

  if (!product) throw await explainReserveFailure(item, session);

  const variant = product.variants.id(item.variantId);

  return {
    productId: product._id,
    variantId: variant._id,
    name: product.name,
    flavor: variant.flavor,
    size: variant.size,
    price: variant.price,
    quantity: item.quantity,
    subtotal: variant.price * item.quantity,
  };
};

export const placeOrder = async (input) => {
  let order;

  await mongoose.connection.transaction(async (session) => {
    const items = [];
    for (const item of input.items) {
      items.push(await reserveItem(item, session));
    }

    //kwentatahin ang halaga
    const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
    const deliveryFee = computeDeliveryFee(input.fulfillment, subtotal);

    //hanapin o gawin ang customer gamit ang phone  number
    const { name, phone, email } = input.customer;
    const customer = await Customer.findOneAndUpdate(
      { phone },
      {
        $set: { name, lastOrderAt: new Date(), ...(email && { email }) },
        $inc: { orderCount: 1 },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        session,
      },
    );

    //gawin ang order
    const isDelivery = input.fulfillment === FULFILLMENT.DELIVERY;
    const isGcash = input.paymentMethod === PAYMENT_METHOD.GCASH;

    [order] = await Order.create(
      [
        {
          orderNumber: generateOrderNumber(),
          customerId: customer._id,
          customer: { name, phone, email },
          items,
          fulfillment: input.fulfillment,
          address: isDelivery ? input.address : undefined,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          paymentMethod: input.paymentMethod,
          gcashReference: isGcash ? input.gcashReference : undefined,
          notes: input.notes,
          statusHistory: [{ status: ORDER_STATUS.PENDING }],
        },
      ],
      { session },
    );

    await StockMovement.insertMany(
      items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        change: -i.quantity,
        reason: STOCK_REASONS.ORDER,
        orderId: order._id,
      })),
      { session },
    );
  });

  return order;
};
