import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { useCart } from "../../lib/cart.jsx";
import { useSettings } from "../../lib/queries.js";
import { peso } from "../../lib/format.js";
import { PageHeading, ProductImage, QuantityInput, Card } from "../../components/ui/Misc.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

export const deliveryFeeFor = (settings, subtotal) => {
  if (!settings) return null;
  const { deliveryFee, freeDeliveryMin } = settings;
  if (freeDeliveryMin !== null && subtotal >= freeDeliveryMin) return 0;
  return deliveryFee;
};

export const Cart = () => {
  const { items, setQuantity, remove, subtotal, keyOf } = useCart();
  const { data: settings } = useSettings();

  if (items.length === 0) {
    return (
      <div className="container-page py-10">
        <PageHeading title="Your Cart" />
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          action={<ButtonLink to="/shop">Browse chocolates</ButtonLink>}
        >
          Find something sweet and add it here.
        </EmptyState>
      </div>
    );
  }

  const fee = deliveryFeeFor(settings, subtotal);
  const toFree = settings?.freeDeliveryMin != null ? settings.freeDeliveryMin - subtotal : null;

  return (
    <div className="container-page py-10">
      <PageHeading
        title="Your Cart"
        action={
          <Link
            to="/shop"
            className="inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4"
          >
            Continue shopping <ArrowRight className="size-4" />
          </Link>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <Card bodyClass="divide-y divide-neutral-200">
          {items.map((item) => {
            const key = keyOf(item);
            return (
              <div key={key} className="flex gap-4 p-4">
                <Link to={`/products/${item.slug}`} className="shrink-0">
                  <ProductImage
                    src={item.photo}
                    alt={item.name}
                    className="size-20 rounded-xl sm:size-24"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <Link to={`/products/${item.slug}`} className="hover:text-brand-700 font-bold">
                      {item.name}
                    </Link>
                    <p className="text-xs text-neutral-500">
                      {item.flavor} · {item.size}
                    </p>
                    <p className="text-sm">{peso(item.price)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <QuantityInput
                      size="sm"
                      value={item.quantity}
                      max={item.stock ?? 99}
                      onChange={(q) => setQuantity(key, q)}
                    />
                    <p className="w-24 text-right font-bold">{peso(item.price * item.quantity)}</p>
                    <button
                      type="button"
                      onClick={() => remove(key)}
                      className="rounded-md p-2 text-red-600 hover:bg-red-50"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </Card>

        <Card title="ORDER SUMMARY" className="lg:sticky lg:top-24">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="font-semibold">{peso(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Delivery fee</dt>
              <dd className="font-semibold">
                {fee === null ? "—" : fee === 0 ? "FREE" : peso(fee)}
              </dd>
            </div>
            <p className="text-xs text-neutral-500">Free if you pick up your order.</p>
          </dl>
          {toFree > 0 && (
            <p className="bg-brand-50 text-brand-900 mt-3 rounded-lg p-2 text-xs">
              Add {peso(toFree)} more for free delivery.
            </p>
          )}
          <div className="mt-4 flex justify-between border-t border-neutral-200 pt-4 text-lg font-extrabold">
            <span>Total</span>
            <span>{peso(subtotal + (fee ?? 0))}</span>
          </div>
          <ButtonLink to="/checkout" full className="mt-4">
            Proceed to checkout
          </ButtonLink>
        </Card>
      </div>
    </div>
  );
};
