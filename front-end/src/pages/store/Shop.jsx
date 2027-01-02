import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Search, Cookie } from "lucide-react";
import { useBrands, useCategories, useProducts } from "../../lib/queries.js";
import { ProductGrid } from "../../components/store/ProductCard.jsx";
import { PageHeading } from "../../components/ui/Misc.jsx";
import { Spinner, ErrorState, EmptyState } from "../../components/ui/Feedback.jsx";

const SORTS = {
  featured: { label: "Featured", fn: null },
  "price-asc": { label: "Price: low to high", fn: (a, b) => minPrice(a) - minPrice(b) },
  "price-desc": { label: "Price: high to low", fn: (a, b) => minPrice(b) - minPrice(a) },
  name: { label: "Name", fn: (a, b) => a.name.localeCompare(b.name) },
};
const minPrice = (p) => Math.min(...p.variants.map((v) => v.price));

export const Shop = () => {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "featured";
  const brand = params.get("brand") ?? "";
  const [search, setSearch] = useState(q);

  const categories = useCategories();
  const brands = useBrands();
  const products = useProducts({ category, q, brand });

  // Hintayin munang tumigil ang pag-type bago maghanap (debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search.trim() === q) return;
      setParams(
        (p) => {
          search.trim() ? p.set("q", search.trim()) : p.delete("q");
          return p;
        },
        { replace: true },
      );
    }, 350);
    return () => clearTimeout(timer);
  }, [search, q, setParams]);

  const setParam = (key, value) =>
    setParams((p) => {
      value ? p.set(key, value) : p.delete(key);
      return p;
    });

  const sorted =
    products.data && SORTS[sort]?.fn ? [...products.data].sort(SORTS[sort].fn) : products.data;

  return (
    <div className="container-page py-10">
      <PageHeading
        title="All chocolates"
        subtitle="Discover delightful chocolates and exciting finds, all in one place. Your next favorite is just a click away!"
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search chocolates</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chocolates…"
            className="focus:border-brand-700 h-11 w-full rounded-lg border border-neutral-300 bg-white pr-3 pl-9 text-sm focus:outline-none"
          />
        </label>
        {brands.data?.length > 0 && (
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">Brand</span>
            <select
              value={brand}
              onChange={(e) => setParam("brand", e.target.value)}
              className="h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm"
            >
              <option value="">All brands</option>
              {brands.data.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex items-center gap-2 text-sm">
          <span className="whitespace-nowrap">Sort by:</span>
          <select
            value={sort}
            onChange={(e) => setParam("sort", e.target.value === "featured" ? "" : e.target.value)}
            className="h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm"
          >
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {categories.data?.length > 0 && (
        <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ slug: "", name: "All" }, ...categories.data].map((c) => (
            <button
              key={c.slug || "all"}
              type="button"
              onClick={() => setParam("category", c.slug)}
              className={`h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
                category === c.slug
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-neutral-300 bg-white hover:border-neutral-900"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {products.isLoading ? (
        <Spinner />
      ) : products.isError ? (
        <ErrorState error={products.error} onRetry={products.refetch} />
      ) : sorted?.length ? (
        <ProductGrid products={sorted} />
      ) : (
        <EmptyState icon={Cookie} title="No chocolates found">
          Try another search or category.
        </EmptyState>
      )}
    </div>
  );
};
