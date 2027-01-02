import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Boxes, History, Minus, Plus, Search } from "lucide-react";
import { keepPreviousData } from "@tanstack/react-query";
import { api, toQuery } from "../../lib/api.js";
import { useAdminMutation, useAdminQuery } from "../../lib/queries.js";
import { formatDateTime, formatFullDate, daysUntil } from "../../lib/format.js";
import { AdminHeader, FilterTabs, Panel, Table, Th, Td } from "../../components/admin/AdminUi.jsx";
import { Badge, Pagination } from "../../components/ui/Misc.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextInput } from "../../components/ui/Field.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Spinner, ErrorState, EmptyState, Notice } from "../../components/ui/Feedback.jsx";

const TABS = [
  { value: "all", label: "All" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
  { value: "expiring", label: "Expiring soon" },
];

const REASON_LABEL = {
  order: "Order",
  cancel: "Cancelled order",
  restock: "Restock",
  adjustment: "Adjustment",
};
const ADJUST_REASONS = ["Damaged / melted", "Expired", "Used as sample", "Recount"];

// Kulay ng expiry: pula kapag expired na, dilaw kapag 30 araw o mas kaunti
const ExpiryBadge = ({ date, stock }) => {
  const days = daysUntil(date);
  if (days === null) return <span className="text-xs text-neutral-400">—</span>;
  const tone =
    stock > 0 && days < 0
      ? "bg-red-100 text-red-800"
      : stock > 0 && days <= 30
        ? "bg-amber-100 text-amber-800"
        : "bg-neutral-100 text-neutral-600";
  const note = days < 0 ? "expired" : days === 0 ? "today" : `${days}d left`;
  return (
    <Badge className={tone}>
      {formatFullDate(date)} · {note}
    </Badge>
  );
};

const stockTone = (v) =>
  v.stock === 0
    ? "bg-red-100 text-red-800"
    : v.stock < v.lowStockAt
      ? "bg-amber-100 text-amber-800"
      : "bg-green-100 text-green-800";

// "Dagdag" o "Bawas": ang frontend ang gumagawa ng negatibong numero para sa backend
const MovementModal = ({ variant, mode, onClose }) => {
  const [direction, setDirection] = useState("remove");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const save = useAdminMutation(
    (body) => api.post("/admin/inventory/movements", body),
    [["inventory"], ["dashboard"], ["admin-products"], ["products"]],
  );

  const isRestock = mode === "restock";
  const qty = Number(quantity);
  const valid = Number.isInteger(qty) && qty > 0 && (isRestock || note.trim().length >= 3);

  const submit = () => {
    const base = { productId: variant.productId, variantId: variant.variantId };
    const body = isRestock
      ? { ...base, reason: "restock", quantity: qty, ...(note.trim() && { note: note.trim() }) }
      : {
          ...base,
          reason: "adjustment",
          change: direction === "add" ? qty : -qty,
          note: note.trim(),
        };
    save.mutate(body, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isRestock ? "Restock" : "Adjust stock"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid} loading={save.isPending}>
            Save
          </Button>
        </>
      }
    >
      <p className="text-sm">
        <span className="font-semibold">{variant.name}</span> · {variant.flavor} · {variant.size}
      </p>
      <p className="text-sm text-neutral-500">Current stock: {variant.stock}</p>

      {!isRestock && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {[
            ["remove", "Remove", Minus],
            ["add", "Add", Plus],
          ].map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setDirection(value)}
              className={`flex h-10 items-center justify-center gap-2 rounded-lg border-2 text-sm font-semibold ${direction === value ? "border-brand-700 bg-brand-50" : "border-neutral-200"}`}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      )}

      <TextInput
        label={isRestock ? "How many pieces were made?" : "How many pieces?"}
        type="number"
        min={1}
        inputMode="numeric"
        className="mt-4"
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
        autoFocus
      />

      {!isRestock && (
        <div className="mt-3 flex flex-wrap gap-2">
          {ADJUST_REASONS.map((r) => (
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
      )}
      <TextInput
        label={isRestock ? "Note" : "Reason"}
        required={!isRestock}
        className="mt-3"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={200}
        hint={isRestock ? "Optional, e.g. batch date" : undefined}
      />

      {qty > 0 && (
        <p className="mt-3 text-sm">
          New stock:{" "}
          <span className="font-bold">
            {isRestock || direction === "add" ? variant.stock + qty : variant.stock - qty}
          </span>
        </p>
      )}
      {save.error && (
        <Notice tone="error" className="mt-3">
          {save.error.message}
        </Notice>
      )}
    </Modal>
  );
};

const HistoryModal = ({ variant, onClose }) => {
  const [page, setPage] = useState(1);
  const path = `/admin/inventory/${variant.productId}/variants/${variant.variantId}/movements${toQuery({ page })}`;
  const { data, isLoading, isError, error } = useAdminQuery(["inventory", "history", path], path, {
    placeholderData: keepPreviousData,
  });

  return (
    <Modal open onClose={onClose} title={`History: ${variant.name}`} size="lg">
      <p className="mb-3 text-sm text-neutral-500">
        {variant.flavor} · {variant.size}
      </p>
      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <Notice tone="error">{error.message}</Notice>
      ) : data.data.length === 0 ? (
        <p className="text-sm text-neutral-500">No stock changes yet.</p>
      ) : (
        <>
          <ul className="divide-y divide-neutral-100 text-sm">
            {data.data.map((m) => (
              <li key={m._id} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  <p className="font-semibold">
                    {REASON_LABEL[m.reason]}
                    {m.orderId?.orderNumber && (
                      <span className="font-normal text-neutral-500">
                        {" "}
                        · {m.orderId.orderNumber}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {formatDateTime(m.createdAt)}
                    {m.userId?.name
                      ? ` · ${m.userId.name}`
                      : m.reason === "order"
                        ? " · customer"
                        : ""}
                  </p>
                  {m.note && <p className="mt-0.5 text-xs text-neutral-600">“{m.note}”</p>}
                </div>
                <span
                  className={`font-bold tabular-nums ${m.change > 0 ? "text-green-700" : "text-red-600"}`}
                >
                  {m.change > 0 ? `+${m.change}` : m.change}
                </span>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={data.meta.totalPages} onChange={setPage} />
        </>
      )}
    </Modal>
  );
};

export const Inventory = () => {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "all";
  const q = params.get("q") ?? "";
  const page = Number(params.get("page") ?? 1);
  const [search, setSearch] = useState(q);
  const [modal, setModal] = useState(null); // { type, variant }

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

  const query = toQuery({ status, q, page, limit: 30 });
  const { data, isLoading, isError, error, refetch } = useAdminQuery(
    ["inventory", query],
    `/admin/inventory${query}`,
    {
      placeholderData: keepPreviousData,
    },
  );

  return (
    <>
      <AdminHeader
        title="Inventory"
        subtitle="Every change is recorded with who made it and why."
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
          <EmptyState icon={Boxes} title="Nothing here">
            {status === "all" ? "Add products first." : "Good news: no items in this list."}
          </EmptyState>
        </Panel>
      ) : (
        <>
          <Panel bodyClass="p-0">
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th className="hidden md:table-cell">Expires</Th>
                  <Th className="text-right">Stock</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((v) => (
                  <tr key={v.variantId} className="hover:bg-neutral-50">
                    <Td>
                      <p className="font-semibold">{v.name}</p>
                      <p className="text-xs text-neutral-500">
                        {v.brand && `${v.brand} · `}
                        {v.flavor} · {v.size}
                        {!v.isShown && " · hidden"}
                      </p>
                      <div className="mt-1 md:hidden">
                        <ExpiryBadge date={v.expiresAt} stock={v.stock} />
                      </div>
                    </Td>
                    <Td className="hidden md:table-cell">
                      <ExpiryBadge date={v.expiresAt} stock={v.stock} />
                    </Td>
                    <Td className="text-right">
                      <Badge className={`${stockTone(v)} tabular-nums`}>{v.stock}</Badge>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" onClick={() => setModal({ type: "restock", variant: v })}>
                          <Plus className="size-3.5" /> Restock
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setModal({ type: "adjust", variant: v })}
                        >
                          Adjust
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setModal({ type: "history", variant: v })}
                          aria-label="History"
                        >
                          <History className="size-4" />
                        </Button>
                      </div>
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

      {modal?.type === "history" && (
        <HistoryModal variant={modal.variant} onClose={() => setModal(null)} />
      )}
      {(modal?.type === "restock" || modal?.type === "adjust") && (
        <MovementModal variant={modal.variant} mode={modal.type} onClose={() => setModal(null)} />
      )}
    </>
  );
};
