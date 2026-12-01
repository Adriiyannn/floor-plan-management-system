"use client";

import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { STATUS_STYLES, formatDate, formatNumber } from "@/lib/utils";
import type { Floor, Project } from "@/types";

interface ProjectDetailsProps {
  project: Project | null;
  floors: Floor[];
  onClose: () => void;
}

/** Read-only detail view for a project (includes its floors). */
export function ProjectDetails({
  project,
  floors,
  onClose,
}: ProjectDetailsProps) {
  const related = project
    ? floors.filter((floor) => floor.project_id === project.id)
    : [];

  return (
    <Modal
      open={Boolean(project)}
      title={project?.project_name ?? "Project"}
      description="Project details"
      onClose={onClose}
    >
      {project ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={STATUS_STYLES[project.status]}>
              {project.status}
            </Badge>
            <span className="text-xs text-gray-400">
              Created {formatDate(project.created_at)}
            </span>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Detail label="Building" value={project.building_name} />
            <Detail label="Location" value={project.location} />
            <Detail
              label="Total floors"
              value={String(related.length)}
            />
            <Detail
              label="Combined floor area"
              value={`${formatNumber(
                related.reduce((s, f) => s + (Number(f.total_area) || 0), 0),
              )} m²`}
            />
          </dl>

          <div>
            <p className="text-sm font-medium text-gray-700">Description</p>
            <p className="mt-1 rounded-lg bg-gray-50 p-3 text-sm leading-6 text-gray-600">
              {project.description?.trim() || "No description provided."}
            </p>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-700">Floors</p>
            {related.length === 0 ? (
              <p className="mt-1 text-sm text-gray-500">
                No floors registered yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-gray-100">
                {related
                  .sort((a, b) => a.floor_number - b.floor_number)
                  .map((floor) => (
                    <li
                      key={floor.id}
                      className="flex items-center justify-between px-3 py-2.5 text-sm"
                    >
                      <span className="font-medium text-gray-800">
                        {floor.floor_name}
                      </span>
                      <span className="text-gray-500">
                        #{floor.floor_number} ·{" "}
                        {formatNumber(floor.total_area)} m²
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-4">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3.5 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-gray-900">{value}</dd>
    </div>
  );
}
