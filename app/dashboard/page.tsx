"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Armchair,
  Building2,
  Cog,
  DoorOpen,
  Layers,
} from "lucide-react";
import { getRecords } from "@/lib/api";
import type {
  Equipment,
  Floor,
  Furniture,
  Project,
  Room,
} from "@/types";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusOverview } from "@/components/dashboard/StatusOverview";
import { RecentProjects } from "@/components/dashboard/RecentProjects";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { ErrorState, EmptyState } from "@/components/ui/States";
import { LoadingState } from "@/components/ui/Spinner";
import { formatNumber } from "@/lib/utils";

interface DashboardData {
  projects: Project[];
  floors: Floor[];
  rooms: Room[];
  furniture: Furniture[];
  equipment: Equipment[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projects, floors, rooms, furniture, equipment] =
        await Promise.all([
          getRecords("projects"),
          getRecords("floors"),
          getRecords("rooms"),
          getRecords("furniture"),
          getRecords("equipment"),
        ]);
      setData({ projects, floors, rooms, furniture, equipment });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <LoadingState label="Loading dashboard…" />;
  if (error && !data)
    return <ErrorState message={error} onRetry={() => void load()} />;

  const stats = data!;
  const activeProjects = stats.projects.filter(
    (p) => p.status !== "Completed",
  ).length;
  const totalFurnitureQty = stats.furniture.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0,
  );
  const totalEquipmentQty = stats.equipment.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          Refresh failed: {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Projects"
          value={stats.projects.length}
          icon={Building2}
          hint={`${activeProjects} active`}
          href="/projects"
          tint="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Total Floors"
          value={stats.floors.length}
          icon={Layers}
          hint="Across all projects"
          href="/floors"
          tint="bg-violet-50 text-violet-600"
        />
        <StatCard
          label="Total Rooms"
          value={stats.rooms.length}
          icon={DoorOpen}
          hint={`${formatNumber(
            stats.rooms.reduce((s, r) => s + (Number(r.room_area) || 0), 0),
            0,
          )} m² combined`}
          href="/rooms"
          tint="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Total Furniture"
          value={stats.furniture.length}
          icon={Armchair}
          hint={`${totalFurnitureQty} items`}
          href="/furniture"
          tint="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Total Equipment"
          value={stats.equipment.length}
          icon={Cog}
          hint={`${totalEquipmentQty} units`}
          href="/equipment"
          tint="bg-rose-50 text-rose-600"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {stats.projects.length === 0 && !loading ? (
            <div className="rounded-xl bg-white ring-1 ring-gray-200">
              <EmptyState
                title="Welcome — your database is empty"
                description="Run the Supabase sample data script (supabase/seed-sample-data.sql) or create your first project."
              />
            </div>
          ) : (
            <RecentProjects projects={stats.projects} />
          )}
        </div>
        <div className="space-y-6">
          <StatusOverview projects={stats.projects} />
          <QuickActions />
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
        <h2 className="text-sm font-semibold text-gray-900">
          Summary statistics
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SummaryTile
            label="Avg. room area"
            value={`${formatNumber(
              stats.rooms.length
                ? stats.rooms.reduce(
                    (s, r) => s + (Number(r.room_area) || 0),
                    0,
                  ) / stats.rooms.length
                : 0,
            )} m²`}
          />
          <SummaryTile
            label="Floors / project"
            value={formatNumber(
              stats.projects.length
                ? stats.floors.length / stats.projects.length
                : 0,
            )}
          />
          <SummaryTile
            label="Rooms / floor"
            value={formatNumber(
              stats.floors.length ? stats.rooms.length / stats.floors.length : 0,
            )}
          />
          <SummaryTile
            label="Items tracked"
            value={formatNumber(totalFurnitureQty + totalEquipmentQty, 0)}
          />
        </div>
      </div>
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 px-4 py-3">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}
