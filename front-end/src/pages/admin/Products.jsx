import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Package, Plus, Search } from "lucide-react";
import { keepPreviousData } from "@tanstack/react-query";
import { useAdminQuery } from "../../lib/queries.js";
import { toQuery } from "../../lib/api.js";
import { peso } from "../../lib/format.js";
import { AdminHeader, FilterTabs, Panel, Table, Th, Td } from "../../components/admin/AdminUi.jsx";
import { Badge, Pagination, ProductImage } from "../../components/ui/Misc.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { Spinner, ErrorState, EmptyState } from "../../components/ui/Feedback.jsx";

const TABS = [
  { value: "all", label: "All" },
  { value: "shown", label: "Shown" },
  { value: "hidden", label: "Hidden" },
  { value: "low-stock", label: "Low stock" },
  { value: "expiring", label: "Expiring soon" },
];

const priceRange = (variants) => {
  const prices = variants.map((v) => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? peso(min) : `${peso(min)} – ${peso(max)}`;
};

const totalStock = (variants) => variants.reduce((sum, v) => sum + v.stock, 0);

export const Products = () => {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "all";
  const q = params.get("q") ?? "";
  const page = Number(params.get("page") ?? 1);
  const [search, setSearch] = useState(q);

  const update = (changes) =>
    setParams((p) => {
      Object.entries(changes).forEach(([k, v]) => (v && v !== "all" ? p.set(k, v) : p.delete(k)));
      if (!("page" in changes)) p.delete("page");
      return p;
    });

  useEffect(() => {
    const t = setTimeout(() => search.trim() !== q && update({ q: search.trim() }), 350);
    return () => clearTimeout(t);
  });

  const query = toQuery({ status, q, page });
  const { data, isLoading, isError, error, refetch } = useAdminQuery(
    ["admin-products", query],
    `/admin/products${query}`,
    {
      placeholderData: keepPreviousData,
    },
  );

  return (
    <>
      <AdminHeader
        title="Products"
        subtitle="Stock is changed in Inventory, not here."
        action={
          <ButtonLink to="/admin/products/new">
            <Plus className="size-4" /> Add product
          </ButtonLink>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs options={TABS} value={status} onChange={(v) => update({ status: v })} />
        <label className="relative sm:w-72">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products"
            className="focus:border-brand-700 bg-surface h-10 w-full rounded-lg border border-neutral-300 pr-3 pl-9 text-sm focus:outline-none"
          />
        </label>
      </div>

      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : data.data.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Package}
            title="No products yet"
            action={<ButtonLink to="/admin/products/new">Add your first product</ButtonLink>}
          />
        </Panel>
      ) : (
        <>
          <Panel bodyClass="p-0">
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th className="hidden sm:table-cell">Category</Th>
                  <Th className="hidden md:table-cell">Price</Th>
                  <Th className="text-right">Stock</Th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((p) => (
                  <tr key={p._id} className="hover:bg-neutral-50">
                    <Td>
                      <Link to={`/admin/products/${p._id}`} className="flex items-center gap-3">
                        <ProductImage
                          src={p.photos?.[0]?.url}
                          alt={p.name}
                          className="size-11 shrink-0 rounded-lg"
                        />
                        <span className="min-w-0">
                          {p.brand && (
                            <span className="block text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                              {p.brand}
                            </span>
                          )}
                          <span className="text-brand-ink block truncate font-semibold hover:underline">
                            {p.name}
                          </span>
                          <span className="flex flex-wrap gap-1 pt-0.5">
                            {!p.isShown && (
                              <Badge className="bg-neutral-200 text-neutral-700">Hidden</Badge>
                            )}
                            {p.isBestSeller && (
                              <Badge className="bg-brand-50 text-brand-ink">Best seller</Badge>
                            )}
                            <span className="text-xs text-neutral-500">
                              {p.variants.length} option{p.variants.length === 1 ? "" : "s"}
                            </span>
                          </span>
                        </span>
                      </Link>
                    </Td>
                    <Td className="hidden sm:table-cell">{p.categoryId?.name ?? "—"}</Td>
                    <Td className="hidden tabular-nums md:table-cell">{priceRange(p.variants)}</Td>
                    <Td className="text-right tabular-nums">
                      <span
                        className={
                          p.variants.some((v) => v.stock < p.lowStockAt)
                            ? "font-semibold text-amber-700"
                            : ""
                        }
                      >
                        {totalStock(p.variants)}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Panel>
          <Pagination
            page={page}
            totalPages={data.meta.totalPages}
            onChange={(p) => update({ page: String(p) })}
          />
        </>
      )}
    </>
  );
};
