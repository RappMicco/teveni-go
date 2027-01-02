import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const isConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.NOTIFY_EMAIL);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

const peso = (n) => `₱${Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

// Para hindi makapasok ang HTML mula sa pangalan o note ng customer sa email
const escapeHtml = (text = "") =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const buildNewOrderEmail = (order) => {
  const lines = order.items
    .map((i) => `${i.quantity} × ${i.name} (${i.flavor}, ${i.size}) — ${peso(i.subtotal)}`)
    .join("\n");
  const address = order.address
    ? `${order.address.street}, ${order.address.barangay}, ${order.address.city}`
    : "Pickup";
  const link = `${env.CLIENT_URL}/admin/orders/${order._id}`;

  const text = [
    `New order ${order.orderNumber}`,
    "",
    `Customer: ${order.customer.name} (${order.customer.phone})`,
    `${order.fulfillment === "delivery" ? "Deliver to" : "Fulfillment"}: ${address}`,
    `Payment: ${order.paymentMethod.toUpperCase()}${order.gcashReference ? ` — ref ${order.gcashReference}` : ""}`,
    "",
    lines,
    "",
    `Total: ${peso(order.total)}`,
    order.notes ? `Notes: ${order.notes}` : "",
    "",
    `Open in admin: ${link}`,
  ].join("\n");

  return {
    subject: `🍫 New order ${order.orderNumber} — ${peso(order.total)}`,
    text,
    html: `<pre style="font-family:inherit">${escapeHtml(text)}</pre>`,
  };
};

// Tinatawag PAGKATAPOS ng transaction. Hindi hinihintay ng controller,
// at hindi dapat magpalya ng order kapag pumalya ang email.
export const notifyNewOrder = async (order) => {
  if (!isConfigured || env.NODE_ENV === "test") return;

  const { subject, text, html } = buildNewOrderEmail(order);
  await transporter.sendMail({
    from: env.MAIL_FROM || env.SMTP_USER,
    to: env.NOTIFY_EMAIL,
    subject,
    text,
    html,
  });
};
