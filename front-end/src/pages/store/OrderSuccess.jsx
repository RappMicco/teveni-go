import { useLocation, useParams } from "react-router";
import { CheckCircle2 } from "lucide-react";
import { peso } from "../../lib/format.js";
import { paymentLabel } from "../../lib/constants.js";
import { LAST_ORDER_KEY } from "./Checkout.jsx";
import { Card } from "../../components/ui/Misc.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";

const readLastOrder = () => {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY));
  } catch {
    return null;
  }
};

export const OrderSuccess = () => {
  const { orderNumber } = useParams();
  const location = useLocation();
  const saved = location.state ?? readLastOrder();
  const order = saved?.receipt?.orderNumber === orderNumber ? saved.receipt : null;

  return (
    <div className="container-page max-w-2xl py-12">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-14 text-green-600" aria-hidden />
        <h1 className="mt-4 text-3xl font-extrabold">Thank you for your order!</h1>
        <p className="mt-2 text-neutral-600">Your order number is</p>
        <p className="text-brand-700 mt-1 text-2xl font-extrabold tracking-wider">{orderNumber}</p>
        <p className="mt-2 text-sm text-neutral-500">
          Save this number. You'll need it to track your order.
        </p>
      </div>

      {order && (
        <>
          {order.paymentMethod === "gcash" && (
            <Notice tone="info" className="mt-8" title="We're checking your GCash payment">
              We'll confirm your order as soon as we see your payment.
            </Notice>
          )}

          <Card title="Order summary" className="mt-6">
            <ul className="divide-y divide-neutral-200 text-sm">
              {order.items.map((item) => (
                <li
                  key={`${item.productId}:${item.variantId}`}
                  className="flex justify-between gap-3 py-2"
                >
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
                <dt>Subtotal</dt>
                <dd>{peso(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery fee</dt>
                <dd>{order.deliveryFee ? peso(order.deliveryFee) : "FREE"}</dd>
              </div>
              <div className="flex justify-between text-base font-extrabold">
                <dt>Total</dt>
                <dd>{peso(order.total)}</dd>
              </div>
              <div className="flex justify-between text-neutral-600">
                <dt>Payment</dt>
                <dd>
                  {paymentLabel[order.paymentMethod]} ·{" "}
                  {order.fulfillment === "pickup" ? "Pickup" : "Delivery"}
                </dd>
              </div>
            </dl>
          </Card>
        </>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink to="/track" state={saved ? { orderNumber, phone: saved.phone } : undefined}>
          Track this order
        </ButtonLink>
        <ButtonLink to="/shop" variant="outline">
          Continue shopping
        </ButtonLink>
      </div>
    </div>
  );
};
