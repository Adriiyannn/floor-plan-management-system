"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createRecord,
  deleteRecord,
  getRecords,
  updateRecord,
} from "@/lib/api";
import type { Floor, Project, Room } from "@/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { LoadingState } from "@/components/ui/Spinner";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { FloorForm } from "@/components/floors/FloorForm";
import { formatDate, formatNumber } from "@/lib/utils";

type ModalState =
  | { mode: "create"; projectId?: string }
  | { mode: "edit"; floor: Floor }
  | null;

export default function FloorsPage() {
  const toast = useToast();
  const [floors, setFloors] = useState<Floor[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("");

  const [modal, setModal] = useState<ModalState>(null);
  const [viewing, setViewing] = useState<Floor | null>(null);
  const [deleting, setDeleting] = useState<Floor | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [floorRows, projectRows, roomRows] = await Promise.all([
        getRecords("floors"),
        getRecords("projects"),
        getRecords("rooms"),
      ]);
      setFloors(floorRows);
      setProjects(projectRows);
      setRooms(roomRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const projectName = useCallback(
    (id: string) =>
      projects.find((project) => project.id === id)?.project_name ??
      "Unknown project",
    [projects],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return floors
      .filter((floor) => {
        const matchesSearch =
          !term ||
          `${floor.floor_name} ${floor.floor_description} ${projectName(floor.project_id)}`
            .toLowerCase()
            .includes(term);
        const matchesProject =
          !projectFilter || floor.project_id === projectFilter;
        return matchesSearch && matchesProject;
      })
      .sort((a, b) => a.floor_number - b.floor_number);
  }, [floors, search, projectFilter, projectName]);

  const handleCreate = async (data: Partial<Floor>) => {
    setSaving(true);
    try {
      await createRecord("floors", data as Record<string, unknown>);
      toast.success("Floor created successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create floor");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (data: Partial<Floor>) => {
    if (modal?.mode !== "edit") return;
    setSaving(true);
    try {
      await updateRecord(
        "floors",
        modal.floor.id,
        data as Record<string, unknown>,
      );
      toast.success("Floor updated successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update floor");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await deleteRecord("floors", deleting.id);
      toast.success("Floor deleted successfully");
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete floor");
    } finally {
      setRemoving(false);
    }
  };

  if (loading && floors.length === 0 && !error)
    return <LoadingState label="Loading floors…" />;
  if (error && floors.length === 0)
    return <ErrorState message={error} onRetry={() => void load()} />;

  const viewingRooms = viewing
    ? rooms.filter((room) => room.floor_id === viewing.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search floors…"
            className="w-full sm:max-w-xs"
          />
          <FilterSelect
            value={projectFilter}
            onChange={setProjectFilter}
            ariaLabel="Filter by project"
            allLabel="All projects"
            options={projects.map((project) => ({
              value: project.id,
              label: project.project_name,
            }))}
            className="sm:max-w-56"
          />
        </div>
        <Button
          onClick={() =>
            setModal({
              mode: "create",
              projectId: projectFilter || undefined,
            })
          }
          disabled={projects.length === 0}
          title={
            projects.length === 0
              ? "Create a project first"
              : "Add a floor"
          }
        >
          <Plus className="h-4 w-4" /> New floor
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        {filtered.length === 0 ? (
          <EmptyState
            title={
              floors.length === 0 ? "No floors yet" : "No matching floors"
            }
            description={
              floors.length === 0
                ? projects.length === 0
                  ? "Create a project first, then add floors to it."
                  : "Add your first floor to a building project."
                : "Try adjusting your search or project filter."
            }
            icon={<Layers className="h-6 w-6" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-3">Floor</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Area</th>
                  <th className="hidden px-5 py-3 sm:table-cell">Rooms</th>
                  <th className="hidden px-5 py-3 lg:table-cell">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((floor) => (
                  <tr key={floor.id} className="transition hover:bg-gray-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">
                        {floor.floor_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        Floor #{floor.floor_number}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {projectName(floor.project_id)}
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {formatNumber(floor.total_area)} m²
                    </td>
                    <td className="hidden px-5 py-3.5 text-gray-600 sm:table-cell">
                      {rooms.filter((room) => room.floor_id === floor.id).length}
                    </td>
                    <td className="hidden px-5 py-3.5 text-gray-500 lg:table-cell">
                      {formatDate(floor.created_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <ActionIcon
                          label="View floor"
                          onClick={() => setViewing(floor)}
                          icon={<Eye className="h-4 w-4" />}
                        />
                        <ActionIcon
                          label="Edit floor"
                          onClick={() => setModal({ mode: "edit", floor })}
                          icon={<Pencil className="h-4 w-4" />}
                        />
                        <ActionIcon
                          label="Delete floor"
                          danger
                          onClick={() => setDeleting(floor)}
                          icon={<Trash2 className="h-4 w-4" />}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modal !== null}
        title={modal?.mode === "edit" ? "Edit floor" : "New floor"}
        description={
          modal?.mode === "edit"
            ? "Update the floor information"
            : "Add a floor to a building project"
        }
        onClose={() => (saving ? undefined : setModal(null))}
      >
        {modal ? (
          <FloorForm
            projects={projects}
            initial={modal.mode === "edit" ? modal.floor : null}
            submitting={saving}
            onSubmit={modal.mode === "edit" ? handleUpdate : handleCreate}
            onCancel={() => setModal(null)}
          />
        ) : null}
      </Modal>

      <Modal
        open={Boolean(viewing)}
        title={viewing?.floor_name ?? "Floor"}
        description="Floor information"
        onClose={() => setViewing(null)}
      >
        {viewing ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3">
              <Info label="Project" value={projectName(viewing.project_id)} />
              <Info label="Floor number" value={`#${viewing.floor_number}`} />
              <Info
                label="Total area"
                value={`${formatNumber(viewing.total_area)} m²`}
              />
              <Info label="Rooms" value={String(viewingRooms.length)} />
              <Info
                label="Created"
                value={formatDate(viewing.created_at)}
                full
              />
            </dl>
            <div>
              <p className="text-sm font-medium text-gray-700">Description</p>
              <p className="mt-1 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                {viewing.floor_description?.trim() || "No description."}
              </p>
            </div>
            <div className="flex justify-end border-t border-gray-100 pt-4">
              <Button variant="secondary" onClick={() => setViewing(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete floor"
        message={`Deleting “${deleting?.floor_name ?? ""}” will also remove its rooms, furniture and equipment (cascade). This cannot be undone.`}
        loading={removing}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function Info({
  label,
  value,
  full = false,
}: {
  label: string;
  value: string;
  full?: boolean;
}) {
  return (
    <div
      className={`rounded-lg bg-gray-50 px-3 py-2.5 ${full ? "col-span-2" : ""}`}
    >
      <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-medium text-gray-900">{value}</dd>
    </div>
  );
}

function ActionIcon({
  label,
  onClick,
  icon,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`rounded-lg p-2 transition ${
        danger
          ? "text-gray-400 hover:bg-rose-50 hover:text-rose-600"
          : "text-gray-400 hover:bg-blue-50 hover:text-blue-600"
      }`}
    >
      {icon}
    </button>
  );
}
