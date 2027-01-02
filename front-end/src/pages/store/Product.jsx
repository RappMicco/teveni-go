import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check, ShoppingBag } from "lucide-react";
import { useProduct } from "../../lib/queries.js";
import { useCart } from "../../lib/cart.jsx";
import { peso, formatFullDate } from "../../lib/format.js";
import { toCartItem } from "../../components/store/ProductCard.jsx";
import { ProductImage, QuantityInput } from "../../components/ui/Misc.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { Spinner, ErrorState } from "../../components/ui/Feedback.jsx";

const Gallery = ({ photos, name }) => {
  const [active, setActive] = useState(0);
  const current = photos[active] ?? photos[0];

  return (
    <div>
      <div className="overflow-hidden rounded-3xl border-2 border-neutral-900 bg-white">
        <ProductImage src={current?.url} alt={name} className="aspect-square w-full" />
      </div>
      {photos.length > 1 && (
        <div className="mt-3 flex gap-2">
          {photos.map((photo, i) => (
            <button
              key={photo._id ?? photo.url}
              type="button"
              onClick={() => setActive(i)}
              className={`overflow-hidden rounded-lg border-2 ${i === active ? "border-brand-700" : "border-transparent"}`}
              aria-label={`Photo ${i + 1}`}
            >
              <img src={photo.url} alt="" className="size-16 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const ProductDetails = ({ product }) => {
  const { add, items, keyOf } = useCart();
  const firstInStock = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstInStock._id);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = product.variants.find((v) => v._id === variantId);
  const inCart = items.find((i) => keyOf(i) === `${product._id}:${variant._id}`)?.quantity ?? 0;
  const available = Math.max(variant.stock - inCart, 0);

  const handleAdd = () => {
    add(toCartItem(product, variant), quantity);
    setAdded(true);
    setQuantity(1);
    setTimeout(() => setAdded(false), 2000);
  };

  // Ipangkat ang mga variant ayon sa flavor kung marami
  return (
    <div>
      {product.categoryId?.name && (
        <Link
          to={`/shop?category=${product.categoryId.slug}`}
          className="text-brand-700 text-xs font-semibold tracking-widest uppercase"
        >
          {product.categoryId.name}
        </Link>
      )}
      {product.brand && (
        <Link
          to={`/shop?brand=${encodeURIComponent(product.brand)}`}
          className="mt-2 block text-sm font-semibold text-neutral-600 hover:text-neutral-900"
        >
          by {product.brand}
        </Link>
      )}
      <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{product.name}</h1>
      <p className="mt-3 text-2xl font-bold">{peso(variant.price)}</p>
      {variant.expiresAt ? (
        <p className="mt-1 text-sm text-neutral-500">
          Best before: {formatFullDate(variant.expiresAt)}
        </p>
      ) : (
        product.bestBeforeDays && (
          <p className="mt-1 text-sm text-neutral-500">
            Best before: {product.bestBeforeDays} days from delivery
          </p>
        )
      )}

      {product.description && (
        <p className="mt-5 whitespace-pre-line text-neutral-700">{product.description}</p>
      )}

      <fieldset className="mt-6">
        <legend className="mb-2 text-sm font-semibold">Choose an option</legend>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((v) => (
            <button
              key={v._id}
              type="button"
              onClick={() => {
                setVariantId(v._id);
                setQuantity(1);
              }}
              disabled={v.stock === 0}
              aria-pressed={v._id === variantId}
              className={`rounded-lg border-2 px-4 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                v._id === variantId
                  ? "border-brand-700 bg-brand-50"
                  : "border-neutral-300 bg-white hover:border-neutral-900"
              }`}
            >
              <span className="block font-semibold">{v.flavor}</span>
              <span className="block text-xs text-neutral-600">
                {v.size} · {v.stock === 0 ? "Sold out" : peso(v.price)}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <QuantityInput value={quantity} onChange={setQuantity} max={Math.max(available, 1)} />
        <Button size="lg" onClick={handleAdd} disabled={available === 0}>
          {added ? <Check className="size-5" /> : <ShoppingBag className="size-5" />}
          {added ? "Added to cart" : variant.stock === 0 ? "Sold out" : "Add to cart"}
        </Button>
      </div>

      <p className="mt-3 text-sm text-neutral-500">
        {variant.stock > 0 && variant.stock <= 5 && `Only ${variant.stock} left. `}
        {inCart > 0 && `${inCart} already in your cart.`}
      </p>

      {added && (
        <ButtonLink to="/cart" variant="outline" className="mt-2">
          View cart
        </ButtonLink>
      )}
    </div>
  );
};

export const Product = () => {
  const { slug } = useParams();
  const { data: product, isLoading, isError, error, refetch } = useProduct(slug);

  return (
    <div className="container-page py-8">
      <Link
        to="/shop"
        className="hover:text-brand-700 mb-6 inline-flex items-center gap-1 text-sm font-medium"
      >
        <ArrowLeft className="size-4" /> Back to shop
      </Link>

      {isLoading ? (
        <Spinner />
      ) : isError ? (
        error.status === 404 ? (
          <ErrorState error={{ message: "This chocolate is no longer available." }} />
        ) : (
          <ErrorState error={error} onRetry={refetch} />
        )
      ) : (
        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          <Gallery photos={product.photos ?? []} name={product.name} />
          <ProductDetails key={product._id} product={product} />
        </div>
      )}
    </div>
  );
};
