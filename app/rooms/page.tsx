"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DoorOpen, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createRecord,
  deleteRecord,
  getRecords,
  updateRecord,
} from "@/lib/api";
import type { Floor, Project, Room } from "@/types";
import { ROOM_TYPES } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { LoadingState } from "@/components/ui/Spinner";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { RoomForm } from "@/components/rooms/RoomForm";
import { ROOM_TYPE_BADGES, formatNumber } from "@/lib/utils";

type ModalState =
  | { mode: "create"; floorId?: string }
  | { mode: "edit"; room: Room }
  | null;

export default function RoomsPage() {
  const toast = useToast();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [floorFilter, setFloorFilter] = useState("");

  const [modal, setModal] = useState<ModalState>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [roomRows, floorRows, projectRows] = await Promise.all([
        getRecords("rooms"),
        getRecords("floors"),
        getRecords("projects"),
      ]);
      setRooms(roomRows);
      setFloors(floorRows);
      setProjects(projectRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const floorLabel = useCallback(
    (floorId: string) => {
      const floor = floors.find((f) => f.id === floorId);
      if (!floor) return "Unknown floor";
      const project = projects.find((p) => p.id === floor.project_id);
      return `${floor.floor_name} · ${project?.project_name ?? "Unknown"}`;
    },
    [floors, projects],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rooms.filter((room) => {
      const matchesSearch =
        !term ||
        `${room.room_name} ${room.room_type} ${room.description} ${floorLabel(room.floor_id)}`
          .toLowerCase()
          .includes(term);
      const matchesType = !typeFilter || room.room_type === typeFilter;
      const matchesFloor = !floorFilter || room.floor_id === floorFilter;
      return matchesSearch && matchesType && matchesFloor;
    });
  }, [rooms, search, typeFilter, floorFilter, floorLabel]);

  const handleCreate = async (data: Partial<Room>) => {
    setSaving(true);
    try {
      await createRecord("rooms", data as Record<string, unknown>);
      toast.success("Room created successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create room");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (data: Partial<Room>) => {
    if (modal?.mode !== "edit") return;
    setSaving(true);
    try {
      await updateRecord("rooms", modal.room.id, data as Record<string, unknown>);
      toast.success("Room updated successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update room");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await deleteRecord("rooms", deleting.id);
      toast.success("Room deleted successfully");
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete room");
    } finally {
      setRemoving(false);
    }
  };

  if (loading && rooms.length === 0 && !error)
    return <LoadingState label="Loading rooms…" />;
  if (error && rooms.length === 0)
    return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search rooms…"
            className="w-full sm:max-w-xs"
          />
          <div className="flex gap-3">
            <FilterSelect
              value={typeFilter}
              onChange={setTypeFilter}
              ariaLabel="Filter by room type"
              allLabel="All types"
              options={ROOM_TYPES.map((type) => ({ value: type, label: type }))}
              className="sm:w-40"
            />
            <FilterSelect
              value={floorFilter}
              onChange={setFloorFilter}
              ariaLabel="Filter by floor"
              allLabel="All floors"
              options={floors.map((floor) => ({
                value: floor.id,
                label: floorLabel(floor.id),
              }))}
              className="sm:max-w-56"
            />
          </div>
        </div>
        <Button
          onClick={() =>
            setModal({ mode: "create", floorId: floorFilter || undefined })
          }
          disabled={floors.length === 0}
          title={floors.length === 0 ? "Create a floor first" : "Add a room"}
        >
          <Plus className="h-4 w-4" /> New room
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        {filtered.length === 0 ? (
          <EmptyState
            title={rooms.length === 0 ? "No rooms yet" : "No matching rooms"}
            description={
              rooms.length === 0
                ? floors.length === 0
                  ? "Create a project and a floor first, then add rooms."
                  : "Add your first room to a floor."
                : "Try adjusting your search or filters."
            }
            icon={<DoorOpen className="h-6 w-6" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-3">Room</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="hidden px-5 py-3 md:table-cell">Floor</th>
                  <th className="px-5 py-3">Dimensions</th>
                  <th className="px-5 py-3">Area</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((room) => (
                  <tr key={room.id} className="transition hover:bg-gray-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">
                        {room.room_name}
                      </p>
                      {room.description ? (
                        <p className="max-w-56 truncate text-xs text-gray-500">
                          {room.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge className={ROOM_TYPE_BADGES[room.room_type]}>
                        {room.room_type}
                      </Badge>
                    </td>
                    <td className="hidden px-5 py-3.5 text-gray-600 md:table-cell">
                      {floorLabel(room.floor_id)}
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {formatNumber(room.length)} × {formatNumber(room.width)} m
                    </td>
                    <td className="px-5 py-3.5 font-medium text-gray-900">
                      {formatNumber(room.room_area)} m²
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <ActionIcon
                          label="Edit room"
                          onClick={() => setModal({ mode: "edit", room })}
                          icon={<Pencil className="h-4 w-4" />}
                        />
                        <ActionIcon
                          label="Delete room"
                          danger
                          onClick={() => setDeleting(room)}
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
        title={modal?.mode === "edit" ? "Edit room" : "New room"}
        description={
          modal?.mode === "edit"
            ? "Update the room information"
            : "Add a room to a floor"
        }
        onClose={() => (saving ? undefined : setModal(null))}
      >
        {modal ? (
          <RoomForm
            floors={floors}
            floorLabel={floorLabel}
            initial={modal.mode === "edit" ? modal.room : null}
            submitting={saving}
            onSubmit={modal.mode === "edit" ? handleUpdate : handleCreate}
            onCancel={() => setModal(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete room"
        message={`Deleting “${deleting?.room_name ?? ""}” will also remove its furniture and equipment (cascade). This cannot be undone.`}
        loading={removing}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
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
