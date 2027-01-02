import { useRef, useState } from "react";
import { ImagePlus, Moon, Trash2 } from "lucide-react";
import { api } from "../../lib/api.js";
import { useAdminMutation, useAdminQuery } from "../../lib/queries.js";
import { AdminHeader, Panel, Switch, useAdminUser } from "../../components/admin/AdminUi.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextInput, TextArea, Checkbox } from "../../components/ui/Field.jsx";
import { Spinner, ErrorState, Notice } from "../../components/ui/Feedback.jsx";

const invalidate = [["admin-settings"], ["settings"]];

const toForm = (s) => ({
  deliveryFee: String(s.deliveryFee ?? 0),
  hasFreeDelivery: s.freeDeliveryMin !== null && s.freeDeliveryMin !== undefined,
  freeDeliveryMin: String(s.freeDeliveryMin ?? 1000),
  gcashName: s.gcash?.name ?? "",
  gcashNumber: s.gcash?.number ?? "",
  phone: s.store?.phone ?? "",
  email: s.store?.email ?? "",
  address: s.store?.address ?? "",
  hours: s.store?.hours ?? "",
  facebook: s.store?.facebook ?? "",
  instagram: s.store?.instagram ?? "",
  heroTitle: s.hero?.title ?? "",
  heroSubtitle: s.hero?.subtitle ?? "",
  announcement: s.announcement ?? "",
});

const toPayload = (f) => ({
  deliveryFee: Number(f.deliveryFee) || 0,
  freeDeliveryMin: f.hasFreeDelivery ? Number(f.freeDeliveryMin) || 0 : null,
  gcash: { name: f.gcashName.trim(), number: f.gcashNumber.replace(/[\s-]/g, "") },
  store: {
    phone: f.phone.trim(),
    email: f.email.trim(),
    address: f.address.trim(),
    hours: f.hours.trim(),
    facebook: f.facebook.trim(),
    instagram: f.instagram.trim(),
  },
  hero: { title: f.heroTitle.trim(), subtitle: f.heroSubtitle.trim() },
  announcement: f.announcement.trim(),
});

const ImageSetting = ({ name, label, image, disabled }) => {
  const inputRef = useRef(null);
  const upload = useAdminMutation((file) => {
    const form = new FormData();
    form.append("image", file);
    return api.post(`/admin/settings/images/${name}`, form);
  }, invalidate);
  const remove = useAdminMutation(() => api.delete(`/admin/settings/images/${name}`), invalidate);
  const error = upload.error ?? remove.error;

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-3">
        {image?.url ? (
          <img
            src={image.url}
            alt=""
            className="bg-surface size-24 rounded-lg border border-neutral-200 object-contain"
          />
        ) : (
          <div className="flex size-24 items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 text-xs text-neutral-400">
            None
          </div>
        )}
        {!disabled && (
          <div className="flex flex-col gap-2">
            <Button
              size="sm"
              variant="outline"
              loading={upload.isPending}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus className="size-4" /> {image?.url ? "Replace" : "Upload"}
            </Button>
            {image?.url && (
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                loading={remove.isPending}
                onClick={() => remove.mutate()}
              >
                <Trash2 className="size-4" /> Remove
              </Button>
            )}
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          if (e.target.files?.[0]) upload.mutate(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error.message}</p>}
    </div>
  );
};

const SettingsForm = ({ settings, readOnly }) => {
  const [form, setForm] = useState(() => toForm(settings));
  const save = useAdminMutation((payload) => api.patch("/admin/settings", payload), invalidate);
  const set = (field) => (e) =>
    setForm((f) => ({
      ...f,
      [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));
  const details = save.error?.details ?? {};

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(toPayload(form));
      }}
    >
      <fieldset disabled={readOnly} className="space-y-6">
        <Panel title="Delivery">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Delivery fee (₱)"
              type="number"
              min={0}
              value={form.deliveryFee}
              onChange={set("deliveryFee")}
              error={details.deliveryFee?.[0]}
            />
            <div>
              <Checkbox
                label="Free delivery for bigger orders"
                checked={form.hasFreeDelivery}
                onChange={set("hasFreeDelivery")}
              />
              {form.hasFreeDelivery && (
                <TextInput
                  label="Free when the order reaches (₱)"
                  type="number"
                  min={0}
                  className="mt-2"
                  value={form.freeDeliveryMin}
                  onChange={set("freeDeliveryMin")}
                />
              )}
            </div>
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            Pickup is always free. Changes apply to new orders only.
          </p>
        </Panel>

        <Panel title="GCash">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Account name"
              value={form.gcashName}
              onChange={set("gcashName")}
              placeholder="e.g. R. M. Rizo"
            />
            <TextInput
              label="GCash number"
              type="tel"
              value={form.gcashNumber}
              onChange={set("gcashNumber")}
              placeholder="09171234567"
              error={details.gcash?.[0]}
            />
            <ImageSetting
              name="gcash-qr"
              label="QR code (optional)"
              image={settings.gcash?.qr}
              disabled={readOnly}
            />
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            Customers see this at checkout when they choose GCash.
          </p>
        </Panel>

        <Panel title="Store information">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Phone" value={form.phone} onChange={set("phone")} />
            <TextInput
              label="Email"
              type="email"
              value={form.email}
              onChange={set("email")}
              error={details.store?.[0]}
            />
            <TextInput
              label="Address (for pickup)"
              className="sm:col-span-2"
              value={form.address}
              onChange={set("address")}
            />
            <TextInput
              label="Store hours"
              value={form.hours}
              onChange={set("hours")}
              placeholder="Mon–Sat, 9 AM – 6 PM"
            />
            <TextInput
              label="Facebook page link"
              value={form.facebook}
              onChange={set("facebook")}
              placeholder="https://facebook.com/..."
            />
            <TextInput
              label="Instagram link"
              value={form.instagram}
              onChange={set("instagram")}
              placeholder="https://instagram.com/..."
            />
          </div>
        </Panel>

        <Panel title="Home page">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Headline"
              className="sm:col-span-2"
              maxLength={80}
              value={form.heroTitle}
              onChange={set("heroTitle")}
              error={details.hero?.[0]}
            />
            <TextArea
              label="Subheadline"
              className="sm:col-span-2"
              maxLength={200}
              value={form.heroSubtitle}
              onChange={set("heroSubtitle")}
            />
            <ImageSetting
              name="hero"
              label="Main photo"
              image={settings.hero?.image}
              disabled={readOnly}
            />
            <TextInput
              label="Announcement bar"
              maxLength={200}
              value={form.announcement}
              onChange={set("announcement")}
              hint="Shown at the very top of the shop. Leave empty to hide."
            />
          </div>
        </Panel>
      </fieldset>

      {!readOnly && (
        <div className="sticky bottom-20 mt-6 flex items-center justify-end gap-3 lg:bottom-4">
          {save.isSuccess && <span className="text-sm font-medium text-green-700">Saved.</span>}
          {save.error && <span className="text-sm text-red-600">{save.error.message}</span>}
          <Button type="submit" size="lg" loading={save.isPending} className="shadow-lg">
            Save settings
          </Button>
        </div>
      )}
    </form>
  );
};

export const Settings = () => {
  const { isOwner, isDark, toggleTheme } = useAdminUser();
  const { data, isLoading, isError, error, refetch } = useAdminQuery(
    ["admin-settings"],
    "/admin/settings",
  );

  return (
    <>
      <AdminHeader
        title="Settings"
        subtitle="Delivery fee, GCash details and what customers see on the home page."
      />
      {/* Personal na setting: para sa lahat ng admin, at nase-save sa device na ito lang */}
      <Panel title="Appearance" className="mb-6">
        <Switch
          icon={Moon}
          label="Dark mode"
          description="Easier on the eyes at night. Saved on this device only."
          checked={isDark}
          onChange={toggleTheme}
        />
      </Panel>

      {!isOwner && (
        <Notice className="mb-4">Only the owner can change the shop settings below.</Notice>
      )}
      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <SettingsForm settings={data.data} readOnly={!isOwner} />
      )}
    </>
  );
};
