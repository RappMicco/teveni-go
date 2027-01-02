import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Search, ShoppingCart } from "lucide-react";
import { keepPreviousData } from "@tanstack/react-query";
import { useAdminQuery } from "../../lib/queries.js";
import { toQuery } from "../../lib/api.js";
import { peso, formatDateTime } from "../../lib/format.js";
import { paymentLabel } from "../../lib/constants.js";
import { AdminHeader, FilterTabs, Panel, Table, Th, Td } from "../../components/admin/AdminUi.jsx";
import { StatusBadge, PaymentBadge, Pagination } from "../../components/ui/Misc.jsx";
import { Spinner, ErrorState, EmptyState } from "../../components/ui/Feedback.jsx";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Out / Ready" },
  { value: "delivered", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export const Orders = () => {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const paymentStatus = params.get("paymentStatus") ?? "";
  const q = params.get("q") ?? "";
  const page = Number(params.get("page") ?? 1);
  const [search, setSearch] = useState(q);

  const update = (changes) =>
    setParams((p) => {
      Object.entries(changes).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
      if (!("page" in changes)) p.delete("page"); // bagong filter: balik sa page 1
      return p;
    });

  useEffect(() => {
    const t = setTimeout(() => search.trim() !== q && update({ q: search.trim() }), 350);
    return () => clearTimeout(t);
  });

  const query = toQuery({ status, paymentStatus, q, page });
  const { data, isLoading, isError, error, refetch } = useAdminQuery(
    ["orders", query],
    `/admin/orders${query}`,
    {
      placeholderData: keepPreviousData, // huwag kumurap habang naglilipat ng page
    },
  );

  return (
    <>
      <AdminHeader title="Orders" subtitle="Newest first. Tap an order to update it." />

      <div className="mb-4 space-y-3">
        <FilterTabs options={STATUS_TABS} value={status} onChange={(v) => update({ status: v })} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search orders</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order number, phone or name"
              className="focus:border-brand-700 bg-surface h-10 w-full rounded-lg border border-neutral-300 pr-3 pl-9 text-sm focus:outline-none"
            />
          </label>
          <select
            value={paymentStatus}
            onChange={(e) => update({ paymentStatus: e.target.value })}
            className="bg-surface h-10 rounded-lg border border-neutral-300 px-3 text-sm"
            aria-label="Payment status"
          >
            <option value="">Any payment</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : data.data.length === 0 ? (
        <Panel>
          <EmptyState icon={ShoppingCart} title="No orders found">
            Try a different filter.
          </EmptyState>
        </Panel>
      ) : (
        <>
          {/* Desktop: table */}
          <Panel bodyClass="p-0" className="hidden md:block">
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Payment</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Total</Th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((o) => (
                  <tr key={o._id} className="hover:bg-neutral-50">
                    <Td>
                      <Link
                        to={`/admin/orders/${o._id}`}
                        className="text-brand-ink font-semibold hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      <p className="text-xs text-neutral-500">{formatDateTime(o.createdAt)}</p>
                    </Td>
                    <Td>
                      <p>{o.customer.name}</p>
                      <p className="text-xs text-neutral-500">
                        {o.customer.phone} · {o.fulfillment === "pickup" ? "Pickup" : "Delivery"}
                      </p>
                    </Td>
                    <Td>
                      <p className="mb-1 text-xs text-neutral-500">
                        {paymentLabel[o.paymentMethod]}
                      </p>
                      <PaymentBadge status={o.paymentStatus} />
                    </Td>
                    <Td>
                      <StatusBadge status={o.status} fulfillment={o.fulfillment} />
                    </Td>
                    <Td className="text-right font-semibold tabular-nums">{peso(o.total)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Panel>

          {/* Mobile: cards */}
          <ul className="space-y-2 md:hidden">
            {data.data.map((o) => (
              <li key={o._id}>
                <Link
                  to={`/admin/orders/${o._id}`}
                  className="bg-surface block rounded-xl border border-neutral-200 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{o.orderNumber}</span>
                    <span className="font-bold tabular-nums">{peso(o.total)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-neutral-600">
                    {o.customer.name} · {o.fulfillment === "pickup" ? "Pickup" : "Delivery"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={o.status} fulfillment={o.fulfillment} />
                    <PaymentBadge status={o.paymentStatus} />
                    <span className="text-xs text-neutral-500">
                      {paymentLabel[o.paymentMethod]}
                    </span>
                    <span className="ml-auto text-xs text-neutral-400">
                      {formatDateTime(o.createdAt)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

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
