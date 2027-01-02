import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { api, ApiError } from "../../lib/api.js";
import { useCart } from "../../lib/cart.jsx";
import { useSettings } from "../../lib/queries.js";
import { peso } from "../../lib/format.js";
import { deliveryFeeFor } from "./Cart.jsx";
import { PageHeading, Card, ProductImage } from "../../components/ui/Misc.jsx";
import { TextInput, TextArea } from "../../components/ui/Field.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";

export const LAST_ORDER_KEY = "tg_last_order";

const PHONE_RE = /^(09|\+639)\d{9}$/;
const cleanPhone = (p) => p.replace(/[\s-]/g, "");

const INITIAL = {
  name: "",
  phone: "",
  email: "",
  fulfillment: "delivery",
  street: "",
  barangay: "",
  city: "Rosario",
  landmark: "",
  paymentMethod: "cash",
  gcashReference: "",
  notes: "",
};

// Ang parehong panuntunan ng backend (order.schema.js), para makita agad ng customer ang mali
const validate = (f) => {
  const errors = {};
  if (f.name.trim().length < 2) errors.name = "Enter your full name.";
  if (!PHONE_RE.test(cleanPhone(f.phone)))
    errors.phone = "Use a PH mobile number, e.g. 09171234567.";
  if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) errors.email = "Enter a valid email.";
  if (f.fulfillment === "delivery") {
    if (f.street.trim().length < 3) errors.street = "Enter your house no. and street.";
    if (f.barangay.trim().length < 2) errors.barangay = "Enter your barangay.";
    if (f.city.trim().length < 2) errors.city = "Enter your city or municipality.";
  }
  if (f.paymentMethod === "gcash" && !/^\d{13}$/.test(f.gcashReference.trim())) {
    errors.gcashReference = "Enter the 13-digit reference number from your GCash receipt.";
  }
  return errors;
};

const toPayload = (f, items) => ({
  customer: {
    name: f.name.trim(),
    phone: cleanPhone(f.phone),
    ...(f.email.trim() && { email: f.email.trim() }),
  },
  items: items.map((i) => ({
    productId: i.productId,
    variantId: i.variantId,
    quantity: i.quantity,
  })),
  fulfillment: f.fulfillment,
  ...(f.fulfillment === "delivery" && {
    address: {
      street: f.street.trim(),
      barangay: f.barangay.trim(),
      city: f.city.trim(),
      ...(f.landmark.trim() && { landmark: f.landmark.trim() }),
    },
  }),
  paymentMethod: f.paymentMethod,
  ...(f.paymentMethod === "gcash" && { gcashReference: f.gcashReference.trim() }),
  ...(f.notes.trim() && { notes: f.notes.trim() }),
});

const Choice = ({ name, value, checked, onChange, title, detail }) => (
  <label
    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border-2 px-4 py-3 text-sm transition-colors ${
      checked
        ? "border-brand-700 bg-brand-50"
        : "border-dashed border-neutral-400 bg-white hover:border-neutral-900"
    }`}
  >
    <span className="flex items-center gap-3">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="accent-brand-700 size-4"
      />
      <span className="font-semibold">{title}</span>
    </span>
    {detail && <span className="text-xs font-semibold">{detail}</span>}
  </label>
);

export const Checkout = () => {
  const { items, subtotal, clear } = useCart();
  const { data: settings } = useSettings();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});

  const placeOrder = useMutation({
    mutationFn: (payload) => api.post("/orders", payload).then((r) => r.data),
    onSuccess: (receipt, payload) => {
      const lastOrder = { receipt, phone: payload.customer.phone };
      try {
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(lastOrder));
      } catch {
        // ayos lang: may state pa rin sa navigate
      }
      clear();
      queryClient.invalidateQueries({ queryKey: ["products"] }); // nagbago ang stock
      navigate(`/order/${receipt.orderNumber}`, { replace: true, state: lastOrder });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });

  if (items.length === 0 && !placeOrder.isSuccess) return <Navigate to="/cart" replace />;

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  const isDelivery = form.fulfillment === "delivery";
  const fee = isDelivery ? (deliveryFeeFor(settings, subtotal) ?? 0) : 0;
  const total = subtotal + fee;

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    placeOrder.mutate(toPayload(form, items));
  };

  const serverError = placeOrder.error instanceof ApiError ? placeOrder.error : null;

  return (
    <div className="container-page py-10">
      <PageHeading title="Details & Payment" />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid items-start gap-6 lg:grid-cols-[1fr_360px]"
      >
        <div className="space-y-6">
          <Card title="Contact Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Full name"
                required
                autoComplete="name"
                value={form.name}
                onChange={set("name")}
                error={errors.name}
              />
              <TextInput
                label="Mobile no."
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="09171234567"
                value={form.phone}
                onChange={set("phone")}
                error={errors.phone}
                hint="We'll text or call this number about your order."
              />
              <TextInput
                label="Email"
                type="email"
                autoComplete="email"
                className="sm:col-span-2"
                value={form.email}
                onChange={set("email")}
                error={errors.email}
                hint="Optional"
              />
            </div>
          </Card>

          <Card title="Delivery Option">
            <div className="space-y-3">
              <Choice
                name="fulfillment"
                value="delivery"
                checked={isDelivery}
                onChange={set("fulfillment")}
                title="Standard delivery"
                detail={
                  settings &&
                  (deliveryFeeFor(settings, subtotal) === 0 ? "FREE" : peso(settings.deliveryFee))
                }
              />
              <Choice
                name="fulfillment"
                value="pickup"
                checked={!isDelivery}
                onChange={set("fulfillment")}
                title="Pickup at the store"
                detail="FREE"
              />
              {!isDelivery && settings?.store?.address && (
                <p className="text-xs text-neutral-600">
                  Pickup at: <span className="font-semibold">{settings.store.address}</span>
                  {settings.store.hours && ` · ${settings.store.hours}`}
                </p>
              )}
            </div>
          </Card>

          {isDelivery && (
            <Card title="Delivery Address">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="House no., street"
                  required
                  className="sm:col-span-2"
                  autoComplete="address-line1"
                  value={form.street}
                  onChange={set("street")}
                  error={errors.street}
                />
                <TextInput
                  label="Barangay"
                  required
                  value={form.barangay}
                  onChange={set("barangay")}
                  error={errors.barangay}
                />
                <TextInput
                  label="City / Municipality"
                  required
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={set("city")}
                  error={errors.city}
                />
                <TextInput
                  label="Landmark"
                  className="sm:col-span-2"
                  value={form.landmark}
                  onChange={set("landmark")}
                  hint="Optional: helps us find you faster"
                />
              </div>
            </Card>
          )}

          <Card title="Payment">
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice
                name="paymentMethod"
                value="cash"
                checked={form.paymentMethod === "cash"}
                onChange={set("paymentMethod")}
                title={isDelivery ? "Cash on delivery" : "Cash on pickup"}
              />
              <Choice
                name="paymentMethod"
                value="gcash"
                checked={form.paymentMethod === "gcash"}
                onChange={set("paymentMethod")}
                title="GCash"
              />
            </div>

            {form.paymentMethod === "gcash" && (
              <div className="border-brand-100 bg-brand-50 mt-4 rounded-xl border p-4">
                {settings?.gcash?.number ? (
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {settings.gcash.qrUrl && (
                      <img
                        src={settings.gcash.qrUrl}
                        alt="GCash QR code"
                        className="size-40 shrink-0 rounded-lg bg-white object-contain p-2"
                      />
                    )}
                    <div className="text-sm">
                      <p className="font-bold">Send {peso(total)} via GCash to:</p>
                      <p className="mt-2 text-lg font-extrabold tracking-wide">
                        {settings.gcash.number}
                      </p>
                      {settings.gcash.name && (
                        <p className="text-neutral-700">{settings.gcash.name}</p>
                      )}
                      <p className="mt-2 text-xs text-neutral-600">
                        Then type the reference number from your GCash receipt below. We'll confirm
                        your order once we see the payment.
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm">
                    GCash details are not available right now. Please choose cash, or message us.
                  </p>
                )}
                <TextInput
                  label="GCash reference no."
                  required
                  inputMode="numeric"
                  maxLength={13}
                  className="mt-4"
                  value={form.gcashReference}
                  onChange={set("gcashReference")}
                  error={errors.gcashReference}
                  placeholder="13 digits"
                />
              </div>
            )}
          </Card>

          <Card title="Notes">
            <TextArea
              label="Anything we should know?"
              maxLength={300}
              value={form.notes}
              onChange={set("notes")}
              hint="Optional: e.g. a message for a gift, or the best time to deliver"
            />
          </Card>
        </div>

        <Card title="Order summary" className="lg:sticky lg:top-24">
          <ul className="divide-y divide-neutral-200">
            {items.map((item) => (
              <li
                key={`${item.productId}:${item.variantId}`}
                className="flex items-center gap-3 py-3 first:pt-0"
              >
                <ProductImage
                  src={item.photo}
                  alt={item.name}
                  className="size-14 shrink-0 rounded-lg"
                />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold">{item.name}</p>
                  <p className="text-xs text-neutral-500">
                    {item.flavor} · {item.size} · ×{item.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold">{peso(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-dashed border-neutral-300 pt-3 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{peso(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Delivery fee</dt>
              <dd>{fee === 0 ? "FREE" : peso(fee)}</dd>
            </div>
          </dl>
          <div className="mt-3 flex justify-between border-t border-neutral-300 pt-3 text-lg font-extrabold">
            <span>Total</span>
            <span>{peso(total)}</span>
          </div>

          {serverError && (
            <Notice tone="error" className="mt-4" title={serverError.message}>
              {serverError.status === 409 && (
                <>
                  Please{" "}
                  <Link to="/cart" className="underline">
                    update your cart
                  </Link>{" "}
                  and try again.
                </>
              )}
              {serverError.details && serverError.status === 400 && (
                <ul className="list-disc pl-4">
                  {Object.values(serverError.details)
                    .flat()
                    .map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                </ul>
              )}
            </Notice>
          )}

          <div className="mt-4 flex gap-2">
            <ButtonLink to="/cart" variant="outline" className="flex-1">
              Back
            </ButtonLink>
            <Button type="submit" className="flex-1" loading={placeOrder.isPending}>
              Place order
            </Button>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500">
            <ShieldCheck className="size-4" /> Prices are confirmed by our system when you place the
            order.
          </p>
        </Card>
      </form>
    </div>
  );
};
