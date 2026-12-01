import { PROJECT_STATUSES, type Project } from "@/types";
import { STATUS_COLORS } from "@/lib/utils";

/** Horizontal bar chart summarising how many projects sit in each status. */
export function StatusOverview({ projects }: { projects: Project[] }) {
  const total = projects.length || 1;

  return (
    <div className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">
          Project status overview
        </h2>
        <span className="text-xs text-gray-400">{projects.length} total</span>
      </div>

      <div className="mt-5 space-y-4">
        {PROJECT_STATUSES.map((status) => {
          const count = projects.filter((p) => p.status === status).length;
          const pct = Math.round((count / total) * 100);
          return (
            <div key={status}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-gray-600">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[status] }}
                  />
                  {status}
                </span>
                <span className="font-medium text-gray-900">
                  {count}{" "}
                  <span className="font-normal text-gray-400">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: STATUS_COLORS[status],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
