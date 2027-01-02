import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { api } from "../../lib/api.js";
import { useAdminMutation, useAdminQuery, useBrands, useCategories } from "../../lib/queries.js";
import { peso } from "../../lib/format.js";
import { AdminHeader, Panel, useAdminUser } from "../../components/admin/AdminUi.jsx";
import { TextInput, TextArea, Select, Checkbox } from "../../components/ui/Field.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Spinner, ErrorState, Notice } from "../../components/ui/Feedback.jsx";

const emptyVariant = () => ({
  key: crypto.randomUUID(),
  flavor: "",
  size: "",
  price: "",
  cost: "",
  expiresAt: "",
});

// <input type="date"> ay "YYYY-MM-DD" ang kailangan
const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");

const fromProduct = (p) => ({
  name: p.name,
  brand: p.brand ?? "",
  categoryId: p.categoryId?._id ?? p.categoryId ?? "",
  description: p.description ?? "",
  isShown: p.isShown,
  isBestSeller: p.isBestSeller ?? false,
  lowStockAt: String(p.lowStockAt ?? 10),
  bestBeforeDays: p.bestBeforeDays ? String(p.bestBeforeDays) : "",
  variants: p.variants.map((v) => ({
    key: v._id,
    _id: v._id,
    flavor: v.flavor,
    size: v.size,
    price: String(v.price),
    cost: v.cost === undefined || v.cost === null ? "" : String(v.cost),
    expiresAt: toDateInput(v.expiresAt),
    stock: v.stock,
  })),
});

const NEW_PRODUCT = {
  name: "",
  brand: "",
  categoryId: "",
  description: "",
  isShown: true,
  isBestSeller: false,
  lowStockAt: "10",
  bestBeforeDays: "",
  variants: [emptyVariant()],
};

const toPayload = (f) => ({
  name: f.name.trim(),
  brand: f.brand.trim(),
  categoryId: f.categoryId,
  description: f.description.trim(),
  isShown: f.isShown,
  isBestSeller: f.isBestSeller,
  lowStockAt: Number(f.lowStockAt) || 0,
  ...(f.bestBeforeDays && { bestBeforeDays: Number(f.bestBeforeDays) }),
  variants: f.variants.map((v) => ({
    ...(v._id && { _id: v._id }),
    flavor: v.flavor.trim(),
    size: v.size.trim(),
    price: Number(v.price),
    ...(v.cost !== "" && { cost: Number(v.cost) }),
    expiresAt: v.expiresAt || null, // null = walang expiration date
  })),
});

// Tubo bawat piraso at porsiyento, hal. "₱40.00 profit (27%)"
const marginText = (price, cost) => {
  const p = Number(price);
  const c = Number(cost);
  if (!price || cost === "" || Number.isNaN(p) || Number.isNaN(c) || p <= 0) return null;
  const profit = p - c;
  return { profit, percent: Math.round((profit / p) * 100) };
};

const Photos = ({ product }) => {
  const inputRef = useRef(null);
  const invalidate = [["admin-product", product._id], ["admin-products"], ["products"]];
  const [error, setError] = useState(null);

  const upload = useAdminMutation((files) => {
    const form = new FormData();
    [...files].forEach((file) => form.append("photos", file));
    return api.post(`/admin/products/${product._id}/photos`, form);
  }, invalidate);

  const remove = useAdminMutation(
    (photoId) => api.delete(`/admin/products/${product._id}/photos/${photoId}`),
    invalidate,
  );

  const handleFiles = (e) => {
    setError(null);
    if (e.target.files?.length)
      upload.mutate(e.target.files, { onError: (err) => setError(err.message) });
    e.target.value = ""; // para mapili ulit ang parehong file
  };

  return (
    <Panel title={`Photos (${product.photos.length}/5)`}>
      {error && (
        <Notice tone="error" className="mb-3">
          {error}
        </Notice>
      )}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {product.photos.map((photo, i) => (
          <div key={photo._id} className="group relative">
            <img src={photo.url} alt="" className="aspect-square w-full rounded-lg object-cover" />
            {i === 0 && (
              <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-[10px] text-white">
                Main
              </span>
            )}
            <button
              type="button"
              onClick={() => remove.mutate(photo._id, { onError: (err) => setError(err.message) })}
              className="absolute top-1 right-1 rounded-full bg-white/90 p-1 text-red-600 shadow"
              aria-label="Remove photo"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        {product.photos.length < 5 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={upload.isPending}
            className="hover:border-brand-700 hover:text-brand-700 flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-neutral-300 text-xs text-neutral-500"
          >
            <ImagePlus className="size-5" />
            {upload.isPending ? "Uploading…" : "Add photos"}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={handleFiles}
      />
      <p className="mt-2 text-xs text-neutral-500">
        JPG, PNG or WEBP, up to 5 MB each. The first photo is shown in the shop.
      </p>
    </Panel>
  );
};

const Form = ({ product }) => {
  const navigate = useNavigate();
  const { isOwner } = useAdminUser();
  const categories = useCategories();
  const brands = useBrands();
  const [form, setForm] = useState(product ? fromProduct(product) : NEW_PRODUCT);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const isEdit = Boolean(product);

  const save = useAdminMutation(
    (payload) =>
      isEdit
        ? api.patch(`/admin/products/${product._id}`, payload)
        : api.post("/admin/products", payload),
    [
      ["admin-products"],
      ["products"],
      ["inventory"],
      ...(isEdit ? [["admin-product", product._id]] : []),
    ],
  );
  const del = useAdminMutation(
    () => api.delete(`/admin/products/${product._id}`),
    [["admin-products"], ["products"], ["inventory"]],
  );

  const set = (field) => (e) =>
    setForm((f) => ({
      ...f,
      [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));
  const setVariant = (key, field, value) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.map((v) => (v.key === key ? { ...v, [field]: value } : v)),
    }));

  const handleSubmit = (e) => {
    e.preventDefault();
    save.mutate(toPayload(form), {
      onSuccess: (res) => {
        if (isEdit)
          setForm(fromProduct(res.data)); // kunin ang mga bagong _id ng mga option
        else navigate(`/admin/products/${res.data._id}`, { replace: true });
      },
    });
  };

  const details = save.error?.details ?? {};

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {save.isSuccess && isEdit && <Notice tone="success">Saved.</Notice>}
      {save.error && (
        <Notice tone="error" title={save.error.message}>
          {Object.entries(details).map(([field, msgs]) => (
            <p key={field}>
              {field}: {msgs.join(", ")}
            </p>
          ))}
        </Notice>
      )}

      <Panel title="Details">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Name"
            required
            value={form.name}
            onChange={set("name")}
            error={details.name?.[0]}
          />
          <TextInput
            label="Brand"
            value={form.brand}
            onChange={set("brand")}
            list="brand-options"
            placeholder="e.g. Toblerone"
            hint="Shown on the moving brand strip on the home page."
            error={details.brand?.[0]}
          />
          <datalist id="brand-options">
            {brands.data?.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
          <Select
            label="Category"
            required
            value={form.categoryId}
            onChange={set("categoryId")}
            error={details.categoryId?.[0]}
          >
            <option value="">Choose a category</option>
            {categories.data?.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>
          <TextInput
            label="Best before (days)"
            type="number"
            min={1}
            value={form.bestBeforeDays}
            onChange={set("bestBeforeDays")}
            hint="Optional"
          />
          <TextArea
            label="Description"
            rows={4}
            value={form.description}
            onChange={set("description")}
            className="sm:col-span-2"
            maxLength={2000}
          />
          <TextInput
            label="Low stock alert at"
            type="number"
            min={0}
            value={form.lowStockAt}
            onChange={set("lowStockAt")}
            hint="We'll flag an option when its stock drops below this."
          />
          <div className="flex flex-col justify-center gap-3">
            <Checkbox label="Show in the shop" checked={form.isShown} onChange={set("isShown")} />
            <Checkbox
              label="Best seller (shown first on the home page)"
              checked={form.isBestSeller}
              onChange={set("isBestSeller")}
            />
          </div>
        </div>
        {categories.data?.length === 0 && (
          <Notice tone="info" className="mt-4">
            No categories yet.{" "}
            <Link to="/admin/categories" className="underline">
              Add one first
            </Link>
            .
          </Notice>
        )}
      </Panel>

      <Panel title="Options (flavor, size, price, cost, expiry)" bodyClass="p-4 sm:p-5 space-y-3">
        {details.variants && <Notice tone="error">{details.variants.join(", ")}</Notice>}
        {form.variants.map((v) => (
          <div
            key={v.key}
            className="grid grid-cols-2 items-end gap-3 rounded-lg bg-neutral-50 p-3 sm:grid-cols-[1fr_1fr_110px_110px_150px_64px_auto]"
          >
            <TextInput
              label="Flavor"
              required
              value={v.flavor}
              onChange={(e) => setVariant(v.key, "flavor", e.target.value)}
              placeholder="Dark"
            />
            <TextInput
              label="Size"
              required
              value={v.size}
              onChange={(e) => setVariant(v.key, "size", e.target.value)}
              placeholder="70 g"
            />
            <TextInput
              label="Price (₱)"
              required
              type="number"
              min={0}
              step="0.01"
              value={v.price}
              onChange={(e) => setVariant(v.key, "price", e.target.value)}
            />
            <TextInput
              label="Cost (₱)"
              type="number"
              min={0}
              step="0.01"
              value={v.cost}
              onChange={(e) => setVariant(v.key, "cost", e.target.value)}
            />
            <TextInput
              label="Expiration date"
              type="date"
              value={v.expiresAt}
              onChange={(e) => setVariant(v.key, "expiresAt", e.target.value)}
            />
            <div className="text-sm">
              <p className="mb-1.5 font-semibold text-neutral-800">Stock</p>
              <p className="flex h-11 items-center text-neutral-600 tabular-nums">{v.stock ?? 0}</p>
            </div>
            {marginText(v.price, v.cost) && (
              <p
                className={`col-span-2 text-xs sm:order-last sm:col-span-7 ${
                  marginText(v.price, v.cost).profit < 0 ? "text-red-600" : "text-green-700"
                }`}
              >
                {marginText(v.price, v.cost).profit < 0 ? "Loss" : "Profit"} per piece:{" "}
                {peso(Math.abs(marginText(v.price, v.cost).profit))} (
                {marginText(v.price, v.cost).percent}%)
              </p>
            )}
            <Button
              variant="ghost"
              className="text-red-600"
              disabled={form.variants.length === 1}
              onClick={() =>
                setForm((f) => ({ ...f, variants: f.variants.filter((x) => x.key !== v.key) }))
              }
              aria-label="Remove option"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <Button
          variant="soft"
          onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }))}
        >
          <Plus className="size-4" /> Add option
        </Button>
        <p className="text-xs text-neutral-500">
          New options start with 0 stock. Add stock in Inventory → Restock. Cost is what you paid
          per piece (puhunan) and is never shown to customers.
        </p>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {isEdit && isOwner ? (
          <Button variant="ghost" className="text-red-600" onClick={() => setDeleteOpen(true)}>
            Delete product
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/admin/products")}>
            Back
          </Button>
          <Button type="submit" loading={save.isPending}>
            {isEdit ? "Save changes" : "Create product"}
          </Button>
        </div>
      </div>

      {isEdit && (
        <Modal
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          title="Delete this product?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={del.isPending}
                onClick={() =>
                  del.mutate(undefined, {
                    onSuccess: () => navigate("/admin/products", { replace: true }),
                  })
                }
              >
                Delete permanently
              </Button>
            </>
          }
        >
          <p className="text-sm text-neutral-600">
            This removes <span className="font-semibold">{product.name}</span> and its photos. Old
            orders keep their copy of the product. To stop selling it for now, uncheck “Show in the
            shop” instead.
          </p>
          {del.error && (
            <Notice tone="error" className="mt-3">
              {del.error.message}
            </Notice>
          )}
        </Modal>
      )}
    </form>
  );
};

export const ProductForm = () => {
  const { id } = useParams();
  const isNew = !id;
  const { data, isLoading, isError, error, refetch } = useAdminQuery(
    ["admin-product", id],
    `/admin/products/${id}`,
    { enabled: !isNew },
  );

  return (
    <>
      <Link
        to="/admin/products"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft className="size-4" /> Products
      </Link>
      <AdminHeader title={isNew ? "Add product" : (data?.data.name ?? "Product")} />
      {isNew ? (
        <Form />
      ) : isLoading ? (
        <Spinner />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className="space-y-6">
          <Photos product={data.data} />
          <Form key={data.data._id} product={data.data} />
        </div>
      )}
    </>
  );
};
