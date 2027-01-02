import { useState } from "react";
import { Pencil, Tags, Trash2 } from "lucide-react";
import { api, fieldError } from "../../lib/api.js";
import { useAdminMutation, useCategories } from "../../lib/queries.js";
import { AdminHeader, Panel, useAdminUser } from "../../components/admin/AdminUi.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextInput } from "../../components/ui/Field.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Spinner, ErrorState, EmptyState, Notice } from "../../components/ui/Feedback.jsx";

const invalidate = [["categories"], ["admin-products"]];

export const Categories = () => {
  const { isOwner } = useAdminUser();
  const { data, isLoading, isError, error, refetch } = useCategories();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(null); // { _id, name }
  const [deleteError, setDeleteError] = useState(null);

  const create = useAdminMutation((body) => api.post("/admin/categories", body), invalidate);
  const rename = useAdminMutation(
    ({ _id, name }) => api.patch(`/admin/categories/${_id}`, { name }),
    invalidate,
  );
  const remove = useAdminMutation((id) => api.delete(`/admin/categories/${id}`), invalidate);

  return (
    <>
      <AdminHeader
        title="Categories"
        subtitle="Group your chocolates so customers can find them faster."
      />

      <Panel title="Add a category" className="mb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate({ name: name.trim() }, { onSuccess: () => setName("") });
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-start"
        >
          <TextInput
            label="Name"
            className="flex-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Dark Chocolate"
            error={
              fieldError(create.error, "name") ??
              (create.error && !create.error.details ? create.error.message : undefined)
            }
          />
          <Button
            type="submit"
            className="sm:mt-7"
            loading={create.isPending}
            disabled={name.trim().length < 2}
          >
            Add
          </Button>
        </form>
      </Panel>

      {deleteError && (
        <Notice tone="error" className="mb-4">
          {deleteError}
        </Notice>
      )}

      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : data.length === 0 ? (
        <Panel>
          <EmptyState icon={Tags} title="No categories yet">
            Add your first one above.
          </EmptyState>
        </Panel>
      ) : (
        <Panel bodyClass="p-0">
          <ul className="divide-y divide-neutral-100">
            {data.map((c) => (
              <li key={c._id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs text-neutral-500">/shop?category={c.slug}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditing({ _id: c._id, name: c.name })}
                    aria-label={`Rename ${c.name}`}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  {isOwner && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() => {
                        setDeleteError(null);
                        if (window.confirm(`Delete "${c.name}"?`))
                          remove.mutate(c._id, { onError: (err) => setDeleteError(err.message) });
                      }}
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Rename category"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              loading={rename.isPending}
              onClick={() => rename.mutate(editing, { onSuccess: () => setEditing(null) })}
            >
              Save
            </Button>
          </>
        }
      >
        {editing && (
          <TextInput
            label="Name"
            value={editing.name}
            onChange={(e) => setEditing((x) => ({ ...x, name: e.target.value }))}
            error={fieldError(rename.error, "name") ?? rename.error?.message}
          />
        )}
        <p className="mt-2 text-xs text-neutral-500">
          The link in the shop will change to match the new name.
        </p>
      </Modal>
    </>
  );
};
