import { useState } from "react";
import { api } from "../../lib/api.js";
import { useAdminMutation } from "../../lib/queries.js";
import { AdminHeader, Panel, useAdminUser } from "../../components/admin/AdminUi.jsx";
import { TextInput } from "../../components/ui/Field.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";

const EMPTY = { currentPassword: "", newPassword: "", confirm: "" };

export const Account = () => {
  const { user } = useAdminUser();
  const [form, setForm] = useState(EMPTY);
  const change = useAdminMutation((body) => api.patch("/auth/password", body));
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const mismatch = form.confirm && form.confirm !== form.newPassword;
  const details = change.error?.details ?? {};

  return (
    <>
      <AdminHeader title="My account" />
      <div className="grid max-w-3xl gap-6">
        <Panel title="Profile">
          <dl className="grid gap-2 text-sm sm:grid-cols-[120px_1fr]">
            <dt className="text-neutral-500">Name</dt>
            <dd className="font-semibold">{user.name}</dd>
            <dt className="text-neutral-500">Email</dt>
            <dd>{user.email}</dd>
            <dt className="text-neutral-500">Role</dt>
            <dd className="capitalize">{user.role}</dd>
          </dl>
        </Panel>

        <Panel title="Change password">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change.mutate(
                { currentPassword: form.currentPassword, newPassword: form.newPassword },
                { onSuccess: () => setForm(EMPTY) },
              );
            }}
            className="grid gap-4 sm:max-w-sm"
          >
            {change.isSuccess && (
              <Notice tone="success">Password changed. Other devices have been logged out.</Notice>
            )}
            <TextInput
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={set("currentPassword")}
              error={details.currentPassword?.[0]}
            />
            <TextInput
              label="New password"
              type="password"
              autoComplete="new-password"
              value={form.newPassword}
              onChange={set("newPassword")}
              error={details.newPassword?.[0]}
              hint="At least 10 characters."
            />
            <TextInput
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={set("confirm")}
              error={mismatch ? "Passwords don't match." : undefined}
            />
            <Button
              type="submit"
              loading={change.isPending}
              disabled={!form.currentPassword || form.newPassword.length < 10 || mismatch}
            >
              Change password
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
};
