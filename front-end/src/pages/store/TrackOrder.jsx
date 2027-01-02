import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { Check, Circle, XCircle } from "lucide-react";
import { api, fieldError } from "../../lib/api.js";
import { peso, formatDateTime } from "../../lib/format.js";
import { statusLabel, paymentLabel, paymentStatusLabel } from "../../lib/constants.js";
import { PageHeading, Card, StatusBadge } from "../../components/ui/Misc.jsx";
import { TextInput } from "../../components/ui/Field.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";

const STEPS = ["pending", "confirmed", "shipped", "delivered"];

const Timeline = ({ order }) => {
  const reached = new Map(order.timeline.map((t) => [t.status, t.at]));
  const cancelled = order.status === "cancelled";

  return (
    <ol className="space-y-4">
      {STEPS.map((step) => {
        const done = reached.has(step);
        if (cancelled && !done) return null;
        return (
          <li key={step} className="flex gap-3">
            <span
              className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${done ? "bg-brand-700 text-white" : "border-2 border-neutral-300 text-neutral-300"}`}
            >
              {done ? <Check className="size-4" /> : <Circle className="size-2 fill-current" />}
            </span>
            <div>
              <p className={`font-semibold ${done ? "" : "text-neutral-400"}`}>
                {statusLabel(step, order.fulfillment)}
              </p>
              {done && reached.get(step) && (
                <p className="text-xs text-neutral-500">{formatDateTime(reached.get(step))}</p>
              )}
            </div>
          </li>
        );
      })}
      {cancelled && (
        <li className="flex gap-3">
          <XCircle className="mt-0.5 size-6 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-red-700">Cancelled</p>
            {reached.get("cancelled") && (
              <p className="text-xs text-neutral-500">{formatDateTime(reached.get("cancelled"))}</p>
            )}
            <p className="mt-1 text-xs text-neutral-600">Questions? Message us and we'll help.</p>
          </div>
        </li>
      )}
    </ol>
  );
};

export const TrackOrder = () => {
  const location = useLocation();
  const [form, setForm] = useState({
    orderNumber: location.state?.orderNumber ?? "",
    phone: location.state?.phone ?? "",
  });

  const track = useMutation({
    mutationFn: (body) => api.post("/orders/track", body).then((r) => r.data),
  });

  // Kapag galing sa "Track this order", hanapin agad
  const { mutate } = track;
  useEffect(() => {
    if (location.state?.orderNumber && location.state?.phone) {
      mutate({ orderNumber: location.state.orderNumber, phone: location.state.phone });
    }
  }, [location.state, mutate]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const order = track.data;

  return (
    <div className="container-page max-w-3xl py-10">
      <PageHeading
        title="Track your order"
        subtitle="Enter the order number from your receipt and the mobile number you used."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          track.mutate({
            orderNumber: form.orderNumber.trim(),
            phone: form.phone.replace(/[\s-]/g, ""),
          });
        }}
        className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
      >
        <TextInput
          label="Order number"
          placeholder="TG-261230-7K3Q"
          value={form.orderNumber}
          onChange={set("orderNumber")}
          error={fieldError(track.error, "orderNumber")}
          autoCapitalize="characters"
        />
        <TextInput
          label="Mobile no."
          type="tel"
          placeholder="09171234567"
          value={form.phone}
          onChange={set("phone")}
          error={fieldError(track.error, "phone")}
        />
        <Button type="submit" size="lg" loading={track.isPending} className="sm:mt-7">
          Track
        </Button>
      </form>

      {track.error && !track.error.details && (
        <Notice tone="error" className="mt-6">
          {track.error.message}
        </Notice>
      )}

      {order && (
        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.2fr]">
          <Card
            title={`Order ${order.orderNumber}`}
            action={<StatusBadge status={order.status} fulfillment={order.fulfillment} />}
          >
            <p className="mb-4 text-sm text-neutral-600">
              Hi {order.customerName}! Placed {formatDateTime(order.placedAt)}.
            </p>
            <Timeline order={order} />
          </Card>
          <Card title="Details">
            <ul className="divide-y divide-neutral-200 text-sm">
              {order.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3 py-2">
                  <span>
                    {item.quantity} × {item.name}{" "}
                    <span className="text-neutral-500">
                      ({item.flavor}, {item.size})
                    </span>
                  </span>
                  <span className="font-semibold">{peso(item.subtotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-neutral-200 pt-3 text-sm">
              <div className="flex justify-between">
                <dt>Delivery fee</dt>
                <dd>{order.deliveryFee ? peso(order.deliveryFee) : "FREE"}</dd>
              </div>
              <div className="flex justify-between font-extrabold">
                <dt>Total</dt>
                <dd>{peso(order.total)}</dd>
              </div>
              <div className="flex justify-between text-neutral-600">
                <dt>Payment</dt>
                <dd>
                  {paymentLabel[order.paymentMethod]} · {paymentStatusLabel[order.paymentStatus]}
                </dd>
              </div>
              <div className="flex justify-between text-neutral-600">
                <dt>{order.fulfillment === "pickup" ? "Pickup" : "Deliver to"}</dt>
                <dd>{order.deliveryArea ?? "At the store"}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </div>
  );
};
