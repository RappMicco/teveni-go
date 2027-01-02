import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, MapPin, Phone, Mail, StickyNote } from "lucide-react";
import { api } from "../../lib/api.js";
import { useAdminMutation, useAdminQuery } from "../../lib/queries.js";
import { peso, formatDateTime } from "../../lib/format.js";
import { NEXT_STATUS, statusLabel, statusActionLabel, paymentLabel } from "../../lib/constants.js";
import { AdminHeader, Panel, useAdminUser } from "../../components/admin/AdminUi.jsx";
import { StatusBadge, PaymentBadge } from "../../components/ui/Misc.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextArea } from "../../components/ui/Field.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Spinner, ErrorState, Notice } from "../../components/ui/Feedback.jsx";

const CANCEL_REASONS = [
  "Customer changed their mind",
  "Payment not received",
  "Out of stock",
  "Outside delivery area",
];

const StatusActions = ({ order, onError }) => {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [note, setNote] = useState("");
  const invalidate = [["order", order._id], ["orders"], ["dashboard"], ["inventory"]];

  const updateStatus = useAdminMutation(
    (body) => api.patch(`/admin/orders/${order._id}/status`, body),
    invalidate,
  );

  const next = NEXT_STATUS[order.status].filter((s) => s !== "cancelled");
  const canCancel = NEXT_STATUS[order.status].includes("cancelled");
  const needsPayment =
    order.status === "pending" && order.paymentMethod === "gcash" && order.paymentStatus !== "paid";

  const run = (body, opts) => updateStatus.mutate(body, { onError, ...opts });

  if (!next.length && !canCancel)
    return (
      <p className="text-sm text-neutral-500">
        This order is {statusLabel(order.status, order.fulfillment).toLowerCase()}. No more steps.
      </p>
    );

  return (
    <div className="space-y-3">
      {needsPayment && (
        <Notice tone="info">
          Verify the GCash payment first (see Payment below), then confirm the order.
        </Notice>
      )}
      <div className="flex flex-wrap gap-2">
        {next.map((status) => (
          <Button
            key={status}
            onClick={() => run({ status })}
            loading={updateStatus.isPending && updateStatus.variables?.status === status}
            disabled={needsPayment && status === "confirmed"}
          >
            {statusActionLabel(status, order.fulfillment)}
          </Button>
        ))}
        {canCancel && (
          <Button
            variant="outline"
            className="border-red-300 text-red-800 hover:bg-red-50"
            onClick={() => setCancelOpen(true)}
          >
            Cancel order
          </Button>
        )}
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={`Cancel ${order.orderNumber}?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelOpen(false)}>
              Keep order
            </Button>
            <Button
              variant="danger"
              disabled={!note.trim()}
              loading={updateStatus.isPending}
              onClick={() =>
                run(
                  { status: "cancelled", note: note.trim() },
                  { onSuccess: () => setCancelOpen(false) },
                )
              }
            >
              Cancel order
            </Button>
          </>
        }
      >
        <p className="text-sm text-neutral-600">
          The items will go back to stock. The customer won't see your reason.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {CANCEL_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setNote(r)}
              className="rounded-full border border-neutral-300 px-3 py-1 text-xs hover:border-neutral-900"
            >
              {r}
            </button>
          ))}
        </div>
        <TextArea
          label="Reason"
          required
          className="mt-3"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
        />
        {order.paymentStatus === "paid" && order.paymentMethod === "gcash" && (
          <Notice tone="info" className="mt-3">
            This order was paid by GCash. After cancelling, the owner can mark it as refunded once
            the money is sent back.
          </Notice>
        )}
      </Modal>
    </div>
  );
};

const PaymentActions = ({ order, isOwner, onError }) => {
  const updatePayment = useAdminMutation(
    (paymentStatus) => api.patch(`/admin/orders/${order._id}/payment`, { paymentStatus }),
    [["order", order._id], ["orders"], ["dashboard"]],
  );
  const run = (status) => updatePayment.mutate(status, { onError });
  const cancelled = order.status === "cancelled";

  return (
    <div className="flex flex-wrap gap-2">
      {order.paymentStatus === "unpaid" && !cancelled && (
        <Button onClick={() => run("paid")} loading={updatePayment.isPending}>
          Mark as paid
        </Button>
      )}
      {order.paymentStatus === "paid" && !cancelled && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => run("unpaid")}
          loading={updatePayment.isPending}
        >
          Undo: mark unpaid
        </Button>
      )}
      {order.paymentStatus === "paid" && cancelled && isOwner && (
        <Button variant="outline" onClick={() => run("refunded")} loading={updatePayment.isPending}>
          Mark as refunded
        </Button>
      )}
    </div>
  );
};

export const OrderDetail = () => {
  const { id } = useParams();
  const { isOwner } = useAdminUser();
  const [actionError, setActionError] = useState(null);
  const { data, isLoading, isError, error, refetch } = useAdminQuery(
    ["order", id],
    `/admin/orders/${id}`,
  );

  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  const order = data.data;
  const onError = (err) => setActionError(err.message);

  return (
    <>
      <Link
        to="/admin/orders"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft className="size-4" /> Orders
      </Link>
      <AdminHeader
        title={order.orderNumber}
        subtitle={`Placed ${formatDateTime(order.createdAt)}`}
        action={
          <div className="flex gap-2">
            <PaymentBadge status={order.paymentStatus} />
            <StatusBadge status={order.status} fulfillment={order.fulfillment} />
          </div>
        }
      />

      {actionError && (
        <Notice tone="error" className="mb-4" title="Couldn't update the order">
          {actionError}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setActionError(null);
              refetch();
            }}
          >
            Refresh
          </button>
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Panel title="Next step">
            <StatusActions order={order} onError={onError} />
          </Panel>

          <Panel title="Items" bodyClass="p-0">
            <ul className="divide-y divide-neutral-100">
              {order.items.map((item) => (
                <li
                  key={`${item.productId}:${item.variantId}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"
                >
                  <span>
                    <span className="font-semibold">
                      {item.quantity} × {item.brand ? `${item.brand} ` : ""}
                      {item.name}
                    </span>
                    <span className="block text-xs text-neutral-500">
                      {item.flavor} · {item.size} · {peso(item.price)} each
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{peso(item.subtotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-neutral-200 px-4 py-3 text-sm sm:px-5">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{peso(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery fee</dt>
                <dd className="tabular-nums">
                  {order.deliveryFee ? peso(order.deliveryFee) : "FREE"}
                </dd>
              </div>
              <div className="flex justify-between text-base font-extrabold">
                <dt>Total</dt>
                <dd className="tabular-nums">{peso(order.total)}</dd>
              </div>
              {order.items.some((i) => typeof i.cost === "number") && (
                <div className="flex justify-between border-t border-dashed border-neutral-200 pt-2 text-xs text-neutral-500">
                  <dt>Profit on items (excl. delivery)</dt>
                  <dd className="tabular-nums">
                    {peso(
                      order.items
                        .filter((i) => typeof i.cost === "number")
                        .reduce((sum, i) => sum + i.subtotal - i.cost * i.quantity, 0),
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </Panel>

          <Panel title="History">
            <ol className="space-y-3 text-sm">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className="bg-brand-700 mt-1.5 size-2 shrink-0 rounded-full" />
                  <div>
                    <p className="font-semibold">{statusLabel(h.status, order.fulfillment)}</p>
                    <p className="text-xs text-neutral-500">
                      {formatDateTime(h.at)}
                      {h.by?.name ? ` · by ${h.by.name}` : " · by customer"}
                    </p>
                    {h.note && (
                      <p className="mt-1 rounded bg-neutral-100 px-2 py-1 text-xs">“{h.note}”</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <p className="font-semibold">{order.customer.name}</p>
            <div className="mt-2 space-y-1.5 text-sm">
              <a
                href={`tel:${order.customer.phone}`}
                className="text-brand-ink flex items-center gap-2 hover:underline"
              >
                <Phone className="size-4" /> {order.customer.phone}
              </a>
              {order.customer.email && (
                <a
                  href={`mailto:${order.customer.email}`}
                  className="text-brand-ink flex items-center gap-2 hover:underline"
                >
                  <Mail className="size-4" /> {order.customer.email}
                </a>
              )}
            </div>
          </Panel>

          <Panel title={order.fulfillment === "pickup" ? "Pickup" : "Delivery"}>
            {order.address ? (
              <p className="flex gap-2 text-sm">
                <MapPin className="mt-0.5 size-4 shrink-0 text-neutral-500" />
                <span>
                  {order.address.street}, {order.address.barangay}, {order.address.city}
                  {order.address.landmark && (
                    <span className="block text-xs text-neutral-500">
                      Landmark: {order.address.landmark}
                    </span>
                  )}
                </span>
              </p>
            ) : (
              <p className="text-sm">The customer will pick this up at the store.</p>
            )}
            {order.notes && (
              <p className="mt-3 flex gap-2 rounded-lg bg-amber-50 p-2 text-sm">
                <StickyNote className="mt-0.5 size-4 shrink-0 text-amber-600" /> {order.notes}
              </p>
            )}
          </Panel>

          <Panel title="Payment">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Method</dt>
                <dd className="font-semibold">{paymentLabel[order.paymentMethod]}</dd>
              </div>
              {order.gcashReference && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">GCash ref.</dt>
                  <dd className="font-mono font-semibold">{order.gcashReference}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-neutral-500">Amount</dt>
                <dd className="font-semibold">{peso(order.total)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-neutral-500">Status</dt>
                <dd>
                  <PaymentBadge status={order.paymentStatus} />
                </dd>
              </div>
              {order.paymentUpdatedAt && (
                <p className="pt-1 text-xs text-neutral-500">
                  Updated {formatDateTime(order.paymentUpdatedAt)}
                  {order.paymentUpdatedBy?.name && ` by ${order.paymentUpdatedBy.name}`}
                </p>
              )}
            </dl>
            {order.paymentMethod === "gcash" &&
              order.paymentStatus === "unpaid" &&
              order.status !== "cancelled" && (
                <p className="mt-3 text-xs text-neutral-600">
                  Open your GCash app and look for{" "}
                  <span className="font-semibold">{peso(order.total)}</span> with reference{" "}
                  <span className="font-mono font-semibold">{order.gcashReference}</span>.
                </p>
              )}
            <div className="mt-3">
              <PaymentActions order={order} isOwner={isOwner} onError={onError} />
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
};
