"use client";

import { useState } from "react";
import type { Floor, Project } from "@/types";
import { validateFloor, type ValidationErrors } from "@/lib/validations";
import { Field, Input, Select, Textarea } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

interface FloorFormProps {
  projects: Project[];
  initial?: Floor | null;
  submitting?: boolean;
  onSubmit: (data: Partial<Floor>) => Promise<void>;
  onCancel: () => void;
}

/** Create / edit form for a floor inside a project. */
export function FloorForm({
  projects,
  initial,
  submitting = false,
  onSubmit,
  onCancel,
}: FloorFormProps) {
  const [form, setForm] = useState({
    project_id: initial?.project_id ?? "",
    floor_name: initial?.floor_name ?? "",
    floor_number:
      initial?.floor_number !== undefined
        ? String(initial.floor_number)
        : "",
    total_area:
      initial?.total_area !== undefined ? String(initial.total_area) : "",
    floor_description: initial?.floor_description ?? "",
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const validation = validateFloor({
      ...form,
      floor_number: form.floor_number === "" ? NaN : Number(form.floor_number),
      total_area: form.total_area === "" ? 0 : Number(form.total_area),
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    await onSubmit({
      project_id: form.project_id,
      floor_name: form.floor_name.trim(),
      floor_number: Number(form.floor_number),
      total_area: Number(form.total_area),
      floor_description: form.floor_description.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Project" required error={errors.project_id}>
        <Select
          value={form.project_id}
          onChange={(e) => set("project_id", e.target.value)}
          invalid={Boolean(errors.project_id)}
          disabled={submitting}
        >
          <option value="">Select a project…</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.project_name}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Floor name" required error={errors.floor_name}>
          <Input
            value={form.floor_name}
            onChange={(e) => set("floor_name", e.target.value)}
            placeholder="Ground Floor"
            invalid={Boolean(errors.floor_name)}
            disabled={submitting}
          />
        </Field>
        <Field label="Floor number" required error={errors.floor_number}>
          <Input
            type="number"
            value={form.floor_number}
            onChange={(e) => set("floor_number", e.target.value)}
            placeholder="0"
            disabled={submitting}
            invalid={Boolean(errors.floor_number)}
          />
        </Field>
      </div>

      <Field
        label="Total area (m²)"
        required
        error={errors.total_area}
        hint="Sum of all room areas on this floor"
      >
        <Input
          type="number"
          step="0.01"
          min="0"
          value={form.total_area}
          onChange={(e) => set("total_area", e.target.value)}
          placeholder="120.5"
          disabled={submitting}
          invalid={Boolean(errors.total_area)}
        />
      </Field>

      <Field label="Description" hint="Optional notes about this floor">
        <Textarea
          value={form.floor_description}
          onChange={(e) => set("floor_description", e.target.value)}
          placeholder="Main living areas…"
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
          {initial ? "Save changes" : "Create floor"}
        </Button>
      </div>
    </form>
  );
}
