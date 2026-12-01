"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Cog, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createRecord,
  deleteRecord,
  getRecords,
  updateRecord,
} from "@/lib/api";
import type {
  Equipment,
  EquipmentCondition,
  Floor,
  Project,
  Room,
} from "@/types";
import { EQUIPMENT_CONDITIONS } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { LoadingState } from "@/components/ui/Spinner";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { EquipmentForm } from "@/components/equipment/EquipmentForm";
import { CONDITION_STYLES } from "@/lib/utils";

type ModalState =
  | { mode: "create"; roomId?: string }
  | { mode: "edit"; item: Equipment }
  | null;

export default function EquipmentPage() {
  const toast = useToast();
  const [items, setItems] = useState<Equipment[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [conditionFilter, setConditionFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");

  const [modal, setModal] = useState<ModalState>(null);
  const [deleting, setDeleting] = useState<Equipment | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [equipmentRows, roomRows, floorRows, projectRows] =
        await Promise.all([
          getRecords("equipment"),
          getRecords("rooms"),
          getRecords("floors"),
          getRecords("projects"),
        ]);
      setItems(equipmentRows);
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
    const set = new Set(items.map((item) => item.equipment_type).filter(Boolean));
    return [...set].sort();
  }, [items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch =
        !term ||
        `${item.equipment_name} ${item.equipment_type} ${item.condition} ${roomLabel(item.room_id)}`
          .toLowerCase()
          .includes(term);      const matchesType = !typeFilter || item.equipment_type === typeFilter;
      const matchesCondition =
        !conditionFilter || item.condition === conditionFilter;
      const matchesRoom = !roomFilter || item.room_id === roomFilter;
      return matchesSearch && matchesType && matchesCondition && matchesRoom;
    });
  }, [items, search, typeFilter, conditionFilter, roomFilter, roomLabel]);

  const totalQty = filtered.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0,
  );

  const handleCreate = async (data: Partial<Equipment>) => {
    setSaving(true);
    try {
      await createRecord("equipment", data as Record<string, unknown>);
      toast.success("Equipment added successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add equipment",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (data: Partial<Equipment>) => {
    if (modal?.mode !== "edit") return;
    setSaving(true);
    try {
      await updateRecord(
        "equipment",
        modal.item.id,
        data as Record<string, unknown>,
      );
      toast.success("Equipment updated successfully");
      setModal(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update equipment",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await deleteRecord("equipment", deleting.id);
      toast.success("Equipment deleted successfully");
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete equipment",
      );
    } finally {
      setRemoving(false);
    }
  };

  if (loading && items.length === 0 && !error)
    return <LoadingState label="Loading equipment…" />;
  if (error && items.length === 0)
    return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search equipment…"
            className="w-full sm:max-w-xs"
          />
          <div className="flex flex-wrap gap-3">
            <FilterSelect
              value={typeFilter}
              onChange={setTypeFilter}
              ariaLabel="Filter by equipment type"
              allLabel="All types"
              options={types.map((type) => ({ value: type, label: type }))}
              className="sm:w-44"
            />
            <FilterSelect
              value={conditionFilter}
              onChange={setConditionFilter}
              ariaLabel="Filter by condition"
              allLabel="All conditions"
              options={EQUIPMENT_CONDITIONS.map((condition) => ({
                value: condition,
                label: condition,
              }))}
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
            title={rooms.length === 0 ? "Create a room first" : "Add equipment"}
          >
            <Plus className="h-4 w-4" /> Add equipment
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        {filtered.length === 0 ? (
          <EmptyState
            title={
              items.length === 0 ? "No equipment yet" : "No matching equipment"
            }
            description={
              items.length === 0
                ? "Equipment assigned to rooms will appear here."
                : "Try adjusting your search or filters."
            }
            icon={<Cog className="h-6 w-6" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-3">Equipment</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="hidden px-5 py-3 md:table-cell">Room</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="px-5 py-3">Condition</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition hover:bg-gray-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">
                        {item.equipment_name}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge className="bg-gray-100 text-gray-700 ring-gray-200">
                        {item.equipment_type || "—"}
                      </Badge>
                    </td>
                    <td className="hidden px-5 py-3.5 text-gray-600 md:table-cell">
                      {roomLabel(item.room_id)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-gray-900">
                      {item.quantity}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        className={
                          CONDITION_STYLES[
                            item.condition as EquipmentCondition
                          ] ?? CONDITION_STYLES.Good
                        }
                      >
                        {item.condition}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <ActionIcon
                          label="Edit equipment"
                          onClick={() => setModal({ mode: "edit", item })}
                          icon={<Pencil className="h-4 w-4" />}
                        />
                        <ActionIcon
                          label="Delete equipment"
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
        title={modal?.mode === "edit" ? "Edit equipment" : "Add equipment"}
        description={
          modal?.mode === "edit"
            ? "Update the equipment information"
            : "Assign equipment to a room"
        }
        onClose={() => (saving ? undefined : setModal(null))}
      >
        {modal ? (
          <EquipmentForm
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
        title="Delete equipment"
        message={`Delete “${deleting?.equipment_name ?? ""}” from the inventory? This cannot be undone.`}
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
