"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  DoorOpen,
  LayoutGrid,
  Pencil,
  RotateCcw,
  Save,
  Eye,
} from "lucide-react";
import { getRecords, updateRecord } from "@/lib/api";
import type { Floor, Project, Room } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { LoadingState } from "@/components/ui/Spinner";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import {
  FloorPlanCanvas,
  autoArrange,
  resolveRects,
  type Rect,
} from "@/components/floor-plan/FloorPlanCanvas";
import { ROOM_TYPE_COLORS, formatNumber } from "@/lib/utils";

export default function FloorPlanPage() {
  const toast = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [projectId, setProjectId] = useState("");
  const [floorId, setFloorId] = useState("");
  const [editable, setEditable] = useState(false);
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [baseline, setBaseline] = useState<Record<string, Rect>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectRows, floorRows, roomRows] = await Promise.all([
        getRecords("projects"),
        getRecords("floors"),
        getRecords("rooms"),
      ]);
      setProjects(projectRows);
      setFloors(floorRows);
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

  const projectFloors = useMemo(
    () =>
      floors
        .filter((floor) => floor.project_id === projectId)
        .sort((a, b) => a.floor_number - b.floor_number),
    [floors, projectId],
  );

  const floorRooms = useMemo(
    () => rooms.filter((room) => room.floor_id === floorId),
    [rooms, floorId],
  );

  // Default selections once data arrives.
  useEffect(() => {
    if (!projectId && projects.length > 0) setProjectId(projects[0].id);
  }, [projects, projectId]);

  useEffect(() => {
    if (projectFloors.length === 0) {
      setFloorId("");
      return;
    }
    if (!projectFloors.some((floor) => floor.id === floorId)) {
      setFloorId(projectFloors[0].id);
    }
  }, [projectFloors, floorId]);

  // Resolve rectangles whenever the room set of the floor changes.
  useEffect(() => {
    const resolved = resolveRects(floorRooms);
    setRects(resolved);
    setBaseline(resolved);
    setEditable(false);
  }, [floorRooms]);

  const dirty = useMemo(() => {
    if (Object.keys(rects).length !== Object.keys(baseline).length) return true;
    return Object.keys(rects).some((id) => {
      const a = rects[id];
      const b = baseline[id];
      if (!a || !b) return true;
      return (
        Math.abs(a.x - b.x) > 0.01 ||
        Math.abs(a.y - b.y) > 0.01 ||
        Math.abs(a.w - b.w) > 0.01 ||
        Math.abs(a.h - b.h) > 0.01
      );
    });
  }, [rects, baseline]);

  const handleRectChange = useCallback((id: string, rect: Rect) => {
    setRects((current) => ({ ...current, [id]: rect }));
  }, []);

  const handleSave = async () => {
    const changed = floorRooms.filter((room) => {
      const next = rects[room.id];
      const prev = baseline[room.id];
      if (!next || !prev) return true;
      return (
        Math.abs(next.x - prev.x) > 0.01 ||
        Math.abs(next.y - prev.y) > 0.01 ||
        Math.abs(next.w - prev.w) > 0.01 ||
        Math.abs(next.h - prev.h) > 0.01
      );
    });
    if (changed.length === 0) {
      toast.info("No layout changes to save");
      return;
    }
    setSaving(true);
    try {
      await Promise.all(
        changed.map((room) => {
          const rect = rects[room.id]!;
          return updateRecord("rooms", room.id, {
            layout_x: rect.x,
            layout_y: rect.y,
            layout_width: rect.w,
            layout_height: rect.h,
          });
        }),
      );
      toast.success(`Layout saved for ${changed.length} room(s)`);
      setBaseline(rects);
      setEditable(false);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save layout",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading && projects.length === 0 && !error)
    return <LoadingState label="Loading floor plans…" />;
  if (error && projects.length === 0)
    return <ErrorState message={error} onRetry={() => void load()} />;

  const floor = floors.find((f) => f.id === floorId) ?? null;
  const usedTypes = [...new Set(floorRooms.map((room) => room.room_type))];
  const totalRoomArea = floorRooms.reduce(
    (sum, room) => sum + (Number(room.room_area) || 0),
    0,
  );

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-gray-700">
                Project
              </span>
              <FilterSelect
                value={projectId}
                onChange={setProjectId}
                ariaLabel="Select project"
                allLabel="Select a project…"
                options={projects.map((project) => ({
                  value: project.id,
                  label: project.project_name,
                }))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-gray-700">
                Floor
              </span>
              <FilterSelect
                value={floorId}
                onChange={setFloorId}
                ariaLabel="Select floor"
                allLabel="Select a floor…"
                options={projectFloors.map((floorRow) => ({
                  value: floorRow.id,
                  label: `${floorRow.floor_name} (#${floorRow.floor_number})`,
                }))}
                className="w-full"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex overflow-hidden rounded-lg ring-1 ring-inset ring-gray-300">
              <button
                type="button"
                onClick={() => setEditable(false)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition ${
                  !editable
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                <Eye className="h-4 w-4" /> View
              </button>
              <button
                type="button"
                onClick={() => setEditable(true)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition ${
                  editable
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                <Pencil className="h-4 w-4" /> Edit layout
              </button>
            </div>

            {editable ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setRects(autoArrange(floorRooms))}
                  title="Arrange rooms in a grid"
                >
                  <LayoutGrid className="h-4 w-4" /> Auto-arrange
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setRects(baseline)}
                  disabled={!dirty || saving}
                >
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
                <Button
                  size="sm"
                  onClick={() => void handleSave()}
                  loading={saving}
                  disabled={!dirty}
                >
                  <Save className="h-4 w-4" /> Save layout
                </Button>
              </>
            ) : null}
          </div>
        </div>

        {editable ? (
          <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 ring-1 ring-inset ring-blue-200">
            Drag a room to move it · drag the bottom-right corner to resize ·
            positions are saved to Supabase through n8n when you press Save.
          </p>
        ) : null}
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Rooms on floor" value={String(floorRooms.length)} />
        <Stat
          label="Room area (sum)"
          value={`${formatNumber(totalRoomArea)} m²`}
        />
        <Stat
          label="Floor total area"
          value={`${formatNumber(floor?.total_area)} m²`}
        />
        <Stat
          label="Layout status"
          value={dirty ? "Unsaved changes" : "Saved"}
          accent={dirty}
        />
      </div>

      {/* Canvas */}
      {floorRooms.length === 0 ? (
        <div className="rounded-xl bg-white ring-1 ring-gray-200">
          <EmptyState
            title={
              floor
                ? "No rooms on this floor yet"
                : "Select a project and floor"
            }
            description={
              floor
                ? "Add rooms from the Rooms page, then arrange them here."
                : "Choose a project and a floor to display its plan."
            }
            icon={<DoorOpen className="h-6 w-6" />}
            action={
              <Link href="/rooms">
                <Button size="sm" variant="secondary">
                  Go to Rooms
                </Button>
              </Link>
            }
          />
        </div>
      ) : (
        <FloorPlanCanvas
          rooms={floorRooms}
          rects={rects}
          editable={editable}
          onRectChange={handleRectChange}
        />
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-gray-200">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Room types
        </span>
        {usedTypes.length === 0 ? (
          <span className="text-sm text-gray-400">No rooms to display</span>
        ) : (
          usedTypes.map((type) => (
            <span key={type} className="flex items-center gap-1.5 text-sm text-gray-600">
              <span
                className="h-3 w-3 rounded-sm"
                style={{ backgroundColor: ROOM_TYPE_COLORS[type] }}
              />
              {type}
            </span>
          ))
        )}
        <span className="ml-auto">
          <Badge className="bg-gray-100 text-gray-600 ring-gray-200">
            Simplified 2D visualization — not CAD
          </Badge>
        </span>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-gray-200">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p
        className={`mt-1 truncate text-lg font-semibold ${
          accent ? "text-amber-600" : "text-gray-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
