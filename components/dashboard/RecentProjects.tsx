import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/States";
import { STATUS_STYLES, formatDate } from "@/lib/utils";
import type { Project } from "@/types";

/** Five most recently created projects, straight from the webhook. */
export function RecentProjects({ projects }: { projects: Project[] }) {
  const recent = [...projects]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 5);

  return (
    <div className="rounded-xl bg-white ring-1 ring-gray-200">
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-900">
          Recent projects
        </h2>
        <Link
          href="/projects"
          className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          View all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {recent.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create your first building project to get started."
          icon={<Building2 className="h-6 w-6" />}
        />
      ) : (
        <ul className="divide-y divide-gray-100">
          {recent.map((project) => (
            <li key={project.id}>
              <Link
                href="/projects"
                className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-gray-50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-600">
                  {project.project_name?.charAt(0)?.toUpperCase() ?? "?"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {project.project_name}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {project.building_name} · {project.location}
                  </p>
                </div>
                <span className="hidden text-xs text-gray-400 sm:block">
                  {formatDate(project.created_at)}
                </span>
                <Badge className={STATUS_STYLES[project.status]}>
                  {project.status}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
