"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Eye,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createRecord,
  deleteRecord,
  getRecords,
  updateRecord,
} from "@/lib/api";
import type { Floor, Project } from "@/types";
import { PROJECT_STATUSES } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { LoadingState } from "@/components/ui/Spinner";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { ProjectDetails } from "@/components/projects/ProjectDetails";
import { STATUS_STYLES, formatDate } from "@/lib/utils";

type ModalState =
  | { mode: "create" }
  | { mode: "edit"; project: Project }
  | null;

export default function ProjectsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modal, setModal] = useState<ModalState>(null);
  const [viewing, setViewing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectRows, floorRows] = await Promise.all([
        getRecords("projects"),
        getRecords("floors"),
      ]);
      setProjects(projectRows);
      setFloors(floorRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesSearch =
        !term ||
        [project.project_name, project.building_name, project.location]
          .join(" ")
          .toLowerCase()
          .includes(term);
      const matchesStatus = !statusFilter || project.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [projects, search, statusFilter]);

  const handleCreate = async (data: Partial<Project>) => {
    setSaving(true);
    try {
      await createRecord("projects", data as Record<string, unknown>);
      toast.success("Project created successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (data: Partial<Project>) => {
    if (modal?.mode !== "edit") return;
    setSaving(true);
    try {
      await updateRecord(
        "projects",
        modal.project.id,
        data as Record<string, unknown>,
      );
      toast.success("Project updated successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update project");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await deleteRecord("projects", deleting.id);
      toast.success("Project deleted successfully");
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete project");
    } finally {
      setRemoving(false);
    }
  };

  if (loading && projects.length === 0 && !error)
    return <LoadingState label="Loading projects…" />;

  if (error && projects.length === 0)
    return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search projects…"
            className="w-full sm:max-w-xs"
          />
          <FilterSelect
            value={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter by status"
            allLabel="All statuses"
            options={PROJECT_STATUSES.map((status) => ({
              value: status,
              label: status,
            }))}
            className="sm:w-48"
          />
        </div>
        <Button onClick={() => setModal({ mode: "create" })}>
          <Plus className="h-4 w-4" /> New project
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        {filtered.length === 0 ? (
          <EmptyState
            title={
              projects.length === 0
                ? "No projects yet"
                : "No matching projects"
            }
            description={
              projects.length === 0
                ? "Create your first building project — it will be stored in Supabase through n8n."
                : "Try adjusting your search or status filter."
            }
            icon={<Building2 className="h-6 w-6" />}
            action={
              projects.length === 0 ? (
                <Button size="sm" onClick={() => setModal({ mode: "create" })}>
                  <Plus className="h-4 w-4" /> New project
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="hidden px-5 py-3 md:table-cell">Floors</th>
                  <th className="hidden px-5 py-3 lg:table-cell">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((project) => (
                  <tr key={project.id} className="transition hover:bg-gray-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">
                        {project.project_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {project.building_name}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {project.location}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge className={STATUS_STYLES[project.status]}>
                        {project.status}
                      </Badge>
                    </td>
                    <td className="hidden px-5 py-3.5 text-gray-600 md:table-cell">
                      {floors.filter((f) => f.project_id === project.id).length}
                    </td>
                    <td className="hidden px-5 py-3.5 text-gray-500 lg:table-cell">
                      {formatDate(project.created_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <IconButton
                          label="View project"
                          onClick={() => setViewing(project)}
                          icon={<Eye className="h-4 w-4" />}
                        />
                        <IconButton
                          label="Edit project"
                          onClick={() => setModal({ mode: "edit", project })}
                          icon={<Pencil className="h-4 w-4" />}
                        />
                        <IconButton
                          label="Delete project"
                          danger
                          onClick={() => setDeleting(project)}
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
        title={modal?.mode === "edit" ? "Edit project" : "New project"}
        description={
          modal?.mode === "edit"
            ? "Update the project information"
            : "Register a new building project"
        }
        onClose={() => (saving ? undefined : setModal(null))}
      >
        {modal ? (
          <ProjectForm
            initial={modal.mode === "edit" ? modal.project : null}
            submitting={saving}
            onSubmit={modal.mode === "edit" ? handleUpdate : handleCreate}
            onCancel={() => setModal(null)}
          />
        ) : null}
      </Modal>

      <ProjectDetails
        project={viewing}
        floors={floors}
        onClose={() => setViewing(null)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete project"
        message={`Deleting “${deleting?.project_name ?? ""}” will also remove its floors, rooms, furniture and equipment (cascade). This cannot be undone.`}
        loading={removing}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function IconButton({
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
