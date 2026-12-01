"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Armchair, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createRecord,
  deleteRecord,
  getRecords,
  updateRecord,
} from "@/lib/api";
import type { Floor, Furniture, Project, Room } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { LoadingState } from "@/components/ui/Spinner";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { FurnitureForm } from "@/components/furniture/FurnitureForm";

type ModalState =
  | { mode: "create"; roomId?: string }
  | { mode: "edit"; item: Furniture }
  | null;

export default function FurniturePage() {
  const toast = useToast();
  const [items, setItems] = useState<Furniture[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");

  const [modal, setModal] = useState<ModalState>(null);
  const [deleting, setDeleting] = useState<Furniture | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [furnitureRows, roomRows, floorRows, projectRows] =
        await Promise.all([
          getRecords("furniture"),
          getRecords("rooms"),
          getRecords("floors"),
          getRecords("projects"),
        ]);
      setItems(furnitureRows);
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

  const roomLabel = useCallback(
    (roomId: string) => {
      const room = rooms.find((r) => r.id === roomId);
      if (!room) return "Unknown room";
      const floor = floors.find((f) => f.id === room.floor_id);
      const project = projects.find((p) => p.id === floor?.project_id);
      return `${room.room_name} · ${floor?.floor_name ?? "?"} · ${project?.project_name ?? "?"}`;
    },
    [rooms, floors, projects],
  );

  const types = useMemo(() => {
    const set = new Set(
      items.map((item) => item.furniture_type).filter(Boolean),
    );
    return [...set].sort();
  }, [items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch =
        !term ||
        `${item.furniture_name} ${item.furniture_type} ${item.description} ${roomLabel(item.room_id)}`
          .toLowerCase()
          .includes(term);
      const matchesType = !typeFilter || item.furniture_type === typeFilter;
      const matchesRoom = !roomFilter || item.room_id === roomFilter;
      return matchesSearch && matchesType && matchesRoom;
    });
  }, [items, search, typeFilter, roomFilter, roomLabel]);

  const totalQty = filtered.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0,
  );

  const handleCreate = async (data: Partial<Furniture>) => {
    setSaving(true);
    try {
      await createRecord("furniture", data as Record<string, unknown>);
      toast.success("Furniture added successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add furniture",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (data: Partial<Furniture>) => {
    if (modal?.mode !== "edit") return;
    setSaving(true);
    try {
      await updateRecord(
        "furniture",
        modal.item.id,
        data as Record<string, unknown>,
      );
      toast.success("Furniture updated successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update furniture",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await deleteRecord("furniture", deleting.id);
      toast.success("Furniture deleted successfully");
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete furniture",
      );
    } finally {
      setRemoving(false);
    }
  };

  if (loading && items.length === 0 && !error)
    return <LoadingState label="Loading furniture…" />;
  if (error && items.length === 0)
    return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search furniture…"
            className="w-full sm:max-w-xs"
          />
          <div className="flex gap-3">
            <FilterSelect
              value={typeFilter}
              onChange={setTypeFilter}
              ariaLabel="Filter by furniture type"
              allLabel="All types"
              options={types.map((type) => ({ value: type, label: type }))}
              className="sm:w-44"
            />
            <FilterSelect
              value={roomFilter}
              onChange={setRoomFilter}
              ariaLabel="Filter by room"
              allLabel="All rooms"
              options={rooms.map((room) => ({
                value: room.id,
                label: roomLabel(room.id),
              }))}
              className="sm:max-w-56"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-gray-500 sm:block">
            {filtered.length} items · {totalQty} units
          </span>
          <Button
            onClick={() =>
              setModal({ mode: "create", roomId: roomFilter || undefined })
            }
            disabled={rooms.length === 0}
            title={rooms.length === 0 ? "Create a room first" : "Add furniture"}
          >
            <Plus className="h-4 w-4" /> Add furniture
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        {filtered.length === 0 ? (
          <EmptyState
            title={
              items.length === 0 ? "No furniture yet" : "No matching furniture"
            }
            description={
              items.length === 0
                ? "Furniture assigned to rooms will appear here."
                : "Try adjusting your search or filters."
            }
            icon={<Armchair className="h-6 w-6" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-3">Furniture</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="hidden px-5 py-3 md:table-cell">Room</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="hidden px-5 py-3 lg:table-cell">Description</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition hover:bg-gray-50/70">
                    <td className="px-5 py-3.5 font-medium text-gray-900">
                      {item.furniture_name}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge className="bg-gray-100 text-gray-700 ring-gray-200">
                        {item.furniture_type || "—"}
                      </Badge>
                    </td>
                    <td className="hidden px-5 py-3.5 text-gray-600 md:table-cell">
                      {roomLabel(item.room_id)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-gray-900">
                      {item.quantity}
                    </td>
                    <td className="hidden max-w-56 truncate px-5 py-3.5 text-gray-500 lg:table-cell">
                      {item.description || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <ActionIcon
                          label="Edit furniture"
                          onClick={() => setModal({ mode: "edit", item })}
                          icon={<Pencil className="h-4 w-4" />}
                        />
                        <ActionIcon
                          label="Delete furniture"
                          danger
                          onClick={() => setDeleting(item)}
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
        title={modal?.mode === "edit" ? "Edit furniture" : "Add furniture"}
        description={
          modal?.mode === "edit"
            ? "Update the furniture information"
            : "Assign furniture to a room"
        }
        onClose={() => (saving ? undefined : setModal(null))}
      >
        {modal ? (
          <FurnitureForm
            rooms={rooms}
            roomLabel={roomLabel}
            initial={modal.mode === "edit" ? modal.item : null}
            submitting={saving}
            onSubmit={modal.mode === "edit" ? handleUpdate : handleCreate}
            onCancel={() => setModal(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete furniture"
        message={`Delete “${deleting?.furniture_name ?? ""}” from the inventory? This cannot be undone.`}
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
