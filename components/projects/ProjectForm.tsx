"use client";

import { useState } from "react";
import { PROJECT_STATUSES, type Project, type ProjectStatus } from "@/types";
import { validateProject, type ValidationErrors } from "@/lib/validations";
import { Field, Input, Select, Textarea } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

export interface ProjectFormProps {
  initial?: Project | null;
  submitting?: boolean;
  onSubmit: (data: Partial<Project>) => Promise<void>;
  onCancel: () => void;
}

/** Create / edit form for a building project. */
export function ProjectForm({
  initial,
  submitting = false,
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const [form, setForm] = useState({
    project_name: initial?.project_name ?? "",
    building_name: initial?.building_name ?? "",
    location: initial?.location ?? "",
    description: initial?.description ?? "",
    status: (initial?.status ?? "Planning") as ProjectStatus,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const validation = validateProject(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    await onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Project name" required error={errors.project_name}>
        <Input
          value={form.project_name}
          onChange={(e) => set("project_name", e.target.value)}
          placeholder="Modern Two-Story House"
          invalid={Boolean(errors.project_name)}
          disabled={submitting}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Building name" required error={errors.building_name}>
          <Input
            value={form.building_name}
            onChange={(e) => set("building_name", e.target.value)}
            placeholder="Modern Residence"
            invalid={Boolean(errors.building_name)}
            disabled={submitting}
          />
        </Field>
        <Field label="Location" required error={errors.location}>
          <Input
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="Iligan City"
            invalid={Boolean(errors.location)}
            disabled={submitting}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" required error={errors.status}>
          <Select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
            disabled={submitting}
          >
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Description" hint="Optional notes about the project">
        <Textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Two-story residential building…"
          disabled={submitting}
        />
      </Field>

      <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {initial ? "Save changes" : "Create project"}
        </Button>
      </div>
    </form>
  );
}
