import { useState } from "react";
import { Navigate } from "react-router";
import { KeyRound, UserPlus } from "lucide-react";
import { api } from "../../lib/api.js";
import { useAdminMutation, useAdminQuery } from "../../lib/queries.js";
import { formatDateTime } from "../../lib/format.js";
import {
  AdminHeader,
  Panel,
  Table,
  Th,
  Td,
  useAdminUser,
} from "../../components/admin/AdminUi.jsx";
import { Badge } from "../../components/ui/Misc.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextInput, Select } from "../../components/ui/Field.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Spinner, ErrorState, Notice } from "../../components/ui/Feedback.jsx";

const invalidate = [["users"]];

const AddUserModal = ({ onClose }) => {
  const [form, setForm] = useState({ name: "", email: "", role: "admin", password: "" });
  const create = useAdminMutation((body) => api.post("/admin/users", body), invalidate);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const details = create.error?.details ?? {};

  return (
    <Modal
      open
      onClose={onClose}
      title="Add a user"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={create.isPending}
            onClick={() => create.mutate(form, { onSuccess: onClose })}
          >
            Create account
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <TextInput
          label="Name"
          value={form.name}
          onChange={set("name")}
          error={details.name?.[0]}
        />
        <TextInput
          label="Email"
          type="email"
          value={form.email}
          onChange={set("email")}
          error={details.email?.[0]}
        />
        <Select
          label="Role"
          value={form.role}
          onChange={set("role")}
          hint="Admins manage orders, products and stock. Owners can also change settings, delete, refund and manage users."
        >
          <option value="admin">Admin</option>
          <option value="owner">Owner</option>
        </Select>
        <TextInput
          label="Temporary password"
          type="text"
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
          error={details.password?.[0]}
          hint="At least 10 characters. Ask them to change it in My account."
        />
        {create.error && !create.error.details && (
          <Notice tone="error">{create.error.message}</Notice>
        )}
      </div>
    </Modal>
  );
};

const ResetPasswordModal = ({ user, onClose }) => {
  const [password, setPassword] = useState("");
  const reset = useAdminMutation(
    (body) => api.put(`/admin/users/${user._id}/password`, body),
    invalidate,
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={`Reset password for ${user.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={reset.isPending}
            disabled={password.length < 10}
            onClick={() => reset.mutate({ password }, { onSuccess: onClose })}
          >
            Reset password
          </Button>
        </>
      }
    >
      <TextInput
        label="New temporary password"
        type="text"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint="At least 10 characters. They will be logged out of all devices."
        error={reset.error?.details?.password?.[0] ?? (reset.error && reset.error.message)}
      />
    </Modal>
  );
};

export const Users = () => {
  const { user: me, isOwner } = useAdminUser();
  const { data, isLoading, isError, error, refetch } = useAdminQuery(["users"], "/admin/users", {
    enabled: isOwner,
  });
  const update = useAdminMutation(
    ({ id, ...body }) => api.patch(`/admin/users/${id}`, body),
    invalidate,
  );
  const [modal, setModal] = useState(null);
  const [actionError, setActionError] = useState(null);

  if (!isOwner) return <Navigate to="/admin" replace />;

  const change = (id, body) => {
    setActionError(null);
    update.mutate({ id, ...body }, { onError: (err) => setActionError(err.message) });
  };

  return (
    <>
      <AdminHeader
        title="Users"
        subtitle="Who can log in to the admin panel."
        action={
          <Button onClick={() => setModal({ type: "add" })}>
            <UserPlus className="size-4" /> Add user
          </Button>
        }
      />
      {actionError && (
        <Notice tone="error" className="mb-4">
          {actionError}
        </Notice>
      )}

      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Panel bodyClass="p-0">
          <Table>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Role</Th>
                <Th className="hidden md:table-cell">Last login</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((u) => {
                const isMe = u._id === me.id;
                return (
                  <tr key={u._id} className={u.isActive ? "" : "bg-neutral-50 text-neutral-400"}>
                    <Td>
                      <p className="font-semibold">
                        {u.name}{" "}
                        {isMe && (
                          <span className="text-xs font-normal text-neutral-500">(you)</span>
                        )}
                      </p>
                      <p className="text-xs text-neutral-500">{u.email}</p>
                      {!u.isActive && (
                        <Badge className="mt-1 bg-neutral-200 text-neutral-600">Deactivated</Badge>
                      )}
                    </Td>
                    <Td>
                      <select
                        value={u.role}
                        disabled={isMe || update.isPending}
                        onChange={(e) => change(u._id, { role: e.target.value })}
                        className="bg-surface h-9 rounded-lg border border-neutral-300 px-2 text-sm capitalize disabled:border-transparent disabled:bg-transparent"
                        aria-label={`Role of ${u.name}`}
                      >
                        <option value="admin">Admin</option>
                        <option value="owner">Owner</option>
                      </select>
                    </Td>
                    <Td className="hidden text-xs md:table-cell">
                      {formatDateTime(u.lastLoginAt)}
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setModal({ type: "reset", user: u })}
                          aria-label={`Reset password of ${u.name}`}
                        >
                          <KeyRound className="size-4" />
                        </Button>
                        {!isMe && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => change(u._id, { isActive: !u.isActive })}
                          >
                            {u.isActive ? "Deactivate" : "Reactivate"}
                          </Button>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Panel>
      )}

      {modal?.type === "add" && <AddUserModal onClose={() => setModal(null)} />}
      {modal?.type === "reset" && (
        <ResetPasswordModal user={modal.user} onClose={() => setModal(null)} />
      )}
    </>
  );
};
