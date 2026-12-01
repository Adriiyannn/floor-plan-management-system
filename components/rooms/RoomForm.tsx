"use client";

import { useState } from "react";
import { ROOM_TYPES, type Floor, type Room, type RoomType } from "@/types";
import { validateRoom, type ValidationErrors } from "@/lib/validations";
import { Field, Input, Select, Textarea } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

interface RoomFormProps {
  floors: Floor[];
  floorLabel: (floorId: string) => string;
  initial?: Room | null;
  submitting?: boolean;
  onSubmit: (data: Partial<Room>) => Promise<void>;
  onCancel: () => void;
}

/** Create / edit form for a room inside a floor. */
export function RoomForm({
  floors,
  floorLabel,
  initial,
  submitting = false,
  onSubmit,
  onCancel,
}: RoomFormProps) {
  const [form, setForm] = useState({
    floor_id: initial?.floor_id ?? "",
    room_name: initial?.room_name ?? "",
    room_type: (initial?.room_type ?? "Other") as RoomType,
    room_area: initial?.room_area !== undefined ? String(initial.room_area) : "",
    length: initial?.length !== undefined ? String(initial.length) : "",
    width: initial?.width !== undefined ? String(initial.width) : "",
    description: initial?.description ?? "",
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const validation = validateRoom({
      ...form,
      room_area: form.room_area === "" ? NaN : Number(form.room_area),
      length: form.length === "" ? NaN : Number(form.length),
      width: form.width === "" ? NaN : Number(form.width),
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const length = Number(form.length);
    const width = Number(form.width);
    await onSubmit({
      floor_id: form.floor_id,
      room_name: form.room_name.trim(),
      room_type: form.room_type,
      room_area:
        form.room_area === ""
          ? Number((length * width).toFixed(2))
          : Number(form.room_area),
      length,
      width,
      description: form.description.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Floor" required error={errors.floor_id}>
          <Select
            value={form.floor_id}
            onChange={(e) => set("floor_id", e.target.value)}
            invalid={Boolean(errors.floor_id)}
            disabled={submitting}
          >
            <option value="">Select a floor…</option>
            {floors.map((floor) => (
              <option key={floor.id} value={floor.id}>
                {floorLabel(floor.id)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Room type" required error={errors.room_type}>
          <Select
            value={form.room_type}
            onChange={(e) => set("room_type", e.target.value)}
            disabled={submitting}
          >
            {ROOM_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Room name" required error={errors.room_name}>
        <Input
          value={form.room_name}
          onChange={(e) => set("room_name", e.target.value)}
          placeholder="Living Room"
          invalid={Boolean(errors.room_name)}
          disabled={submitting}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Length (m)" required error={errors.length}>
          <Input
            type="number"
            step="0.01"
            min="0.1"
            value={form.length}
            onChange={(e) => set("length", e.target.value)}
            placeholder="5"
            disabled={submitting}
            invalid={Boolean(errors.length)}
          />
        </Field>
        <Field label="Width (m)" required error={errors.width}>
          <Input
            type="number"
            step="0.01"
            min="0.1"
            value={form.width}
            onChange={(e) => set("width", e.target.value)}
            placeholder="4"
            disabled={submitting}
            invalid={Boolean(errors.width)}
          />
        </Field>
        <Field
          label="Area (m²)"
          error={errors.room_area}
          hint="Auto from L × W if empty"
        >
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.room_area}
            onChange={(e) => set("room_area", e.target.value)}
            placeholder="20"
            disabled={submitting}
            invalid={Boolean(errors.room_area)}
          />
        </Field>
      </div>

      <Field label="Description" hint="Optional notes about this room">
        <Textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Main gathering area…"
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
          {initial ? "Save changes" : "Create room"}
        </Button>
      </div>
    </form>
  );
}
