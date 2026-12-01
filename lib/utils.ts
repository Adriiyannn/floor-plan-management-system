import type { EquipmentCondition, ProjectStatus, RoomType } from "@/types";

/** Tiny class-name combiner (no external dependency). */
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

/** Formats an ISO timestamp as a readable date. */
export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Formats a numeric value with a fixed number of decimals. */
export function formatNumber(
  value: number | string | null | undefined,
  digits = 1,
): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (n === null || n === undefined || Number.isNaN(n)) return "0";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

/** Badge styles per project status. */
export const STATUS_STYLES: Record<ProjectStatus, string> = {
  Planning: "bg-amber-100 text-amber-700 ring-amber-200",
  "In Progress": "bg-blue-100 text-blue-700 ring-blue-200",
  Completed: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  "On Hold": "bg-gray-100 text-gray-700 ring-gray-200",
};

/** Accent dot colour per project status (used in charts). */
export const STATUS_COLORS: Record<ProjectStatus, string> = {
  Planning: "#f59e0b",
  "In Progress": "#2563eb",
  Completed: "#10b981",
  "On Hold": "#64748b",
};

/** Badge styles per equipment condition. */
export const CONDITION_STYLES: Record<EquipmentCondition, string> = {
  New: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  Good: "bg-blue-100 text-blue-700 ring-blue-200",
  Fair: "bg-amber-100 text-amber-700 ring-amber-200",
  Poor: "bg-orange-100 text-orange-700 ring-orange-200",
  "Needs Repair": "bg-rose-100 text-rose-700 ring-rose-200",
};

/** Fill colours used by the Floor Plan Viewer for every room type. */
export const ROOM_TYPE_COLORS: Record<RoomType, string> = {
  Bedroom: "#6366f1",
  Kitchen: "#f59e0b",
  Bathroom: "#0ea5e9",
  "Living Room": "#10b981",
  Office: "#8b5cf6",
  Storage: "#64748b",
  "Dining Room": "#ec4899",
  Hallway: "#a3a3a3",
  "Meeting Room": "#14b8a6",
  Reception: "#06b6d4",
  "Server Room": "#ef4444",
  Other: "#94a3b8",
};

/** Soft background variant of the room type colours (badges / legends). */
export const ROOM_TYPE_BADGES: Record<RoomType, string> = {
  Bedroom: "bg-indigo-100 text-indigo-700 ring-indigo-200",
  Kitchen: "bg-amber-100 text-amber-700 ring-amber-200",
  Bathroom: "bg-sky-100 text-sky-700 ring-sky-200",
  "Living Room": "bg-emerald-100 text-emerald-700 ring-emerald-200",
  Office: "bg-violet-100 text-violet-700 ring-violet-200",
  Storage: "bg-slate-100 text-slate-700 ring-slate-200",
  "Dining Room": "bg-pink-100 text-pink-700 ring-pink-200",
  Hallway: "bg-neutral-100 text-neutral-700 ring-neutral-200",
  "Meeting Room": "bg-teal-100 text-teal-700 ring-teal-200",
  Reception: "bg-cyan-100 text-cyan-700 ring-cyan-200",
  "Server Room": "bg-red-100 text-red-700 ring-red-200",
  Other: "bg-gray-100 text-gray-700 ring-gray-200",
};

/** Extracts the first letters of a name for avatars. */
export function initials(name?: string | null): string {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}
