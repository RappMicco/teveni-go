import { useState } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  CalendarClock,
  CalendarX,
  PiggyBank,
  ArrowRight,
  Clock,
  PackageX,
  Smartphone,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useAdminQuery } from "../../lib/queries.js";
import { peso, formatDateTime } from "../../lib/format.js";
import { AdminHeader, Panel, useAdminUser } from "../../components/admin/AdminUi.jsx";
import { StatusBadge, PaymentBadge } from "../../components/ui/Misc.jsx";
import { Spinner, ErrorState } from "../../components/ui/Feedback.jsx";

const StatTile = ({ label, value, sub, icon: Icon, to, tone = "neutral" }) => {
  const tones = {
    neutral: "bg-surface",
    attention: "bg-amber-50 ring-amber-200",
    danger: "bg-red-50 ring-red-200",
  };
  const body = (
    <div className={`h-full rounded-xl p-4 ring-1 ring-neutral-200 ${tones[tone]}`}>
      <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
        {label}
        {Icon && <Icon className="size-4" aria-hidden />}
      </div>
      <p className="mt-2 text-2xl font-extrabold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-neutral-500">{sub}</p>}
    </div>
  );
  return to ? (
    <Link to={to} className="block hover:opacity-90">
      {body}
    </Link>
  ) : (
    body
  );
};

// Isang serye, iisang kulay. May tooltip sa hover/focus, at may nakatagong table para sa screen reader.
const SalesChart = ({ days }) => {
  const [active, setActive] = useState(null);
  const max = Math.max(...days.map((d) => d.total), 1);
  const dayName = (date) =>
    new Date(`${date}T00:00:00+08:00`).toLocaleDateString("en-PH", {
      weekday: "short",
      timeZone: "Asia/Manila",
    });

  return (
    <div>
      <div
        className="relative flex h-44 items-end gap-2 border-b border-neutral-300 sm:gap-4"
        role="img"
        aria-label="Sales in the last 7 days"
      >
        {days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            className="group relative flex h-full flex-1 items-end justify-center"
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            aria-label={`${dayName(d.date)}: ${peso(d.total)}, ${d.orders} orders`}
          >
            <span
              className={`w-full max-w-10 rounded-t-[4px] transition-colors ${active === i ? "bg-chart-strong" : "bg-chart"}`}
              style={{ height: `${Math.max((d.total / max) * 100, d.total ? 2 : 0)}%` }}
            />
            {active === i && (
              <span className="pointer-events-none absolute bottom-full mb-2 rounded-md bg-neutral-900 px-2 py-1 text-xs whitespace-nowrap text-neutral-50 shadow">
                {peso(d.total)} · {d.orders} order{d.orders === 1 ? "" : "s"}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-4">
        {days.map((d) => (
          <span key={d.date} className="flex-1 text-center text-xs text-neutral-500">
            {dayName(d.date)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Sales in the last 7 days</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th>{d.date}</th>
              <td>{peso(d.total)}</td>
              <td>{d.orders} orders</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const Dashboard = () => {
  const { user } = useAdminUser();
  const { data, isLoading, isError, error, refetch } = useAdminQuery(
    ["dashboard"],
    "/admin/dashboard",
    {
      refetchInterval: 60_000, // i-refresh bawat minuto para makita ang bagong order
    },
  );

  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  const d = data.data;

  return (
    <>
      <AdminHeader
        title={`Hello, ${user.name.split(" ")[0]}!`}
        subtitle="Here's how the shop is doing."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Sales today"
          icon={TrendingUp}
          value={peso(d.sales.today.total)}
          sub={`${d.sales.today.orders} order${d.sales.today.orders === 1 ? "" : "s"}`}
        />
        <StatTile
          label="Sales this month"
          icon={Wallet}
          value={peso(d.sales.month.total)}
          sub={`${peso(d.sales.collectedThisMonth)} collected`}
        />
        <StatTile
          label="Pending orders"
          icon={Clock}
          value={d.orders.pending}
          sub={`${d.orders.confirmed} confirmed · ${d.orders.shipped} out`}
          to="/admin/orders?status=pending"
          tone={d.orders.pending ? "attention" : "neutral"}
        />
        <StatTile
          label="GCash to verify"
          icon={Smartphone}
          value={d.orders.gcashToVerify}
          sub="Check your GCash app"
          to="/admin/orders?paymentStatus=unpaid"
          tone={d.orders.gcashToVerify ? "attention" : "neutral"}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Profit this month"
          icon={PiggyBank}
          value={peso(d.sales.profitThisMonth)}
          sub={
            d.sales.revenueWithCost < d.sales.month.total
              ? "Only items with a cost"
              : "Sales minus cost"
          }
        />
        <StatTile
          label="Expiring in 30 days"
          icon={CalendarClock}
          value={d.stock.expiringSoon}
          sub="options with stock"
          to="/admin/inventory?status=expiring"
          tone={d.stock.expiringSoon ? "attention" : "neutral"}
        />
        <StatTile
          label="Expired, still in stock"
          icon={CalendarX}
          value={d.stock.expired}
          sub="remove or adjust"
          to="/admin/inventory?status=expiring"
          tone={d.stock.expired ? "danger" : "neutral"}
        />
        <StatTile
          label="Low / out of stock"
          icon={AlertTriangle}
          value={`${d.stock.low} / ${d.stock.out}`}
          sub="options"
          to="/admin/inventory?status=low"
          tone={d.stock.out ? "danger" : d.stock.low ? "attention" : "neutral"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Sales, last 7 days">
          <SalesChart days={d.salesByDay} />
        </Panel>

        <Panel title="Best sellers this month" bodyClass="p-0">
          {d.bestSellers.length ? (
            <ol className="divide-y divide-neutral-100">
              {d.bestSellers.map((b, i) => (
                <li
                  key={`${b.productId}:${b.variantId}`}
                  className="flex items-center gap-3 px-4 py-3 text-sm sm:px-5"
                >
                  <span className="w-5 text-neutral-400 tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{b.name}</span>
                    <span className="text-xs text-neutral-500">
                      {b.flavor} · {b.size}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold tabular-nums">{b.quantity} sold</span>
                    <span className="text-xs text-neutral-500">{peso(b.revenue)}</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="p-5 text-sm text-neutral-500">No sales yet this month.</p>
          )}
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title="Recent orders"
        bodyClass="p-0"
        action={
          <Link
            to="/admin/orders"
            className="text-brand-ink inline-flex items-center gap-1 text-xs font-semibold"
          >
            View all <ArrowRight className="size-3.5" />
          </Link>
        }
      >
        {d.recentOrders.length ? (
          <ul className="divide-y divide-neutral-100">
            {d.recentOrders.map((o) => (
              <li key={o._id}>
                <Link
                  to={`/admin/orders/${o._id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm hover:bg-neutral-50 sm:px-5"
                >
                  <span className="font-semibold">{o.orderNumber}</span>
                  <span className="text-neutral-600">{o.customer?.name}</span>
                  <span className="ml-auto flex items-center gap-2">
                    <PaymentBadge status={o.paymentStatus} />
                    <StatusBadge status={o.status} />
                    <span className="w-24 text-right font-semibold tabular-nums">
                      {peso(o.total)}
                    </span>
                  </span>
                  <span className="w-full text-xs text-neutral-400">
                    {formatDateTime(o.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-5 text-sm text-neutral-500">No orders yet.</p>
        )}
      </Panel>
    </>
  );
};
