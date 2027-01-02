import { useState } from "react";
import { Link } from "react-router";
import { Check } from "lucide-react";
import { ProductImage, Badge } from "../ui/Misc.jsx";
import { useCart } from "../../lib/cart.jsx";
import { peso, bestBeforeLabel } from "../../lib/format.js";

export const toCartItem = (product, variant) => ({
  productId: product._id,
  variantId: variant._id,
  slug: product.slug,
  name: product.name,
  brand: product.brand,
  flavor: variant.flavor,
  size: variant.size,
  price: variant.price,
  stock: variant.stock,
  photo: product.photos?.[0]?.url ?? null,
});

export const ProductCard = ({ product }) => {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  const inStock = product.variants.filter((v) => v.stock > 0);
  const prices = product.variants.map((v) => v.price);
  const minPrice = Math.min(...prices);
  const hasRange = new Set(prices).size > 1;
  const onlyOne = product.variants.length === 1 && inStock.length === 1;

  const handleAdd = () => {
    add(toCartItem(product, inStock[0]), 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article className="group flex flex-col rounded-2xl border-2 border-neutral-900 bg-white p-3">
      <Link to={`/products/${product.slug}`} className="relative block overflow-hidden rounded-xl">
        <ProductImage
          src={product.photos?.[0]?.url}
          alt={product.name}
          className="aspect-square w-full transition-transform duration-300 group-hover:scale-105"
        />
        {product.isBestSeller && (
          <Badge className="bg-brand-700 absolute top-2 left-2 text-white">Best seller</Badge>
        )}
        {inStock.length === 0 && (
          <Badge className="absolute top-2 right-2 bg-neutral-900 text-white">Sold out</Badge>
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        {product.brand && (
          <p className="text-brand-700 text-[11px] font-semibold tracking-wider uppercase">
            {product.brand}
          </p>
        )}
        <Link to={`/products/${product.slug}`} className="hover:text-brand-700 leading-snug">
          {product.name}
        </Link>
        {bestBeforeLabel(product) && (
          <p className="mt-1 text-xs text-neutral-500">{bestBeforeLabel(product)}</p>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="text-sm font-bold">
            {hasRange && <span className="font-normal text-neutral-500">from </span>}
            {peso(minPrice)}
          </p>
          {onlyOne ? (
            <button
              type="button"
              onClick={handleAdd}
              className="bg-brand-700 hover:bg-brand-800 inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-semibold text-white"
            >
              {added ? (
                <>
                  <Check className="size-3.5" /> Added
                </>
              ) : (
                "Add"
              )}
            </button>
          ) : (
            <Link
              to={`/products/${product.slug}`}
              className={`inline-flex h-8 items-center rounded-md px-3 text-xs font-semibold ${
                inStock.length
                  ? "bg-brand-700 hover:bg-brand-800 text-white"
                  : "bg-neutral-200 text-neutral-600"
              }`}
            >
              {inStock.length ? "Choose" : "View"}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

export const ProductGrid = ({ products }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
    {products.map((p) => (
      <ProductCard key={p._id} product={p} />
    ))}
  </div>
);
