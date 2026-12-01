"use client";

import { useState } from "react";
import type { Furniture, Room } from "@/types";
import { validateFurniture, type ValidationErrors } from "@/lib/validations";
import { Field, Input, Select, Textarea } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

const COMMON_TYPES = [
  "Seating",
  "Table",
  "Bed",
  "Storage",
  "Lighting",
  "Decor",
  "Other",
];

interface FurnitureFormProps {
  rooms: Room[];
  roomLabel: (roomId: string) => string;
  initial?: Furniture | null;
  submitting?: boolean;
  onSubmit: (data: Partial<Furniture>) => Promise<void>;
  onCancel: () => void;
}

/** Create / edit form for a furniture item assigned to a room. */
export function FurnitureForm({
  rooms,
  roomLabel,
  initial,
  submitting = false,
  onSubmit,
  onCancel,
}: FurnitureFormProps) {
  const [form, setForm] = useState({
    room_id: initial?.room_id ?? "",
    furniture_name: initial?.furniture_name ?? "",
    furniture_type: initial?.furniture_type ?? "",
    quantity: initial?.quantity !== undefined ? String(initial.quantity) : "1",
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
    const validation = validateFurniture({
      ...form,
      quantity: form.quantity === "" ? NaN : Number(form.quantity),
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    await onSubmit({
      room_id: form.room_id,
      furniture_name: form.furniture_name.trim(),
      furniture_type: form.furniture_type.trim(),
      quantity: Number(form.quantity),
      description: form.description.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Room" required error={errors.room_id}>
        <Select
          value={form.room_id}
          onChange={(e) => set("room_id", e.target.value)}
          invalid={Boolean(errors.room_id)}
          disabled={submitting}
        >
          <option value="">Select a room…</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {roomLabel(room.id)}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Furniture name" required error={errors.furniture_name}>
          <Input
            value={form.furniture_name}
            onChange={(e) => set("furniture_name", e.target.value)}
            placeholder="Sofa"
            invalid={Boolean(errors.furniture_name)}
            disabled={submitting}
          />
        </Field>
        <Field label="Furniture type" required error={errors.furniture_type}>
          <Input
            value={form.furniture_type}
            onChange={(e) => set("furniture_type", e.target.value)}
            placeholder="Seating"
            list="furniture-types"
            invalid={Boolean(errors.furniture_type)}
            disabled={submitting}
          />
          <datalist id="furniture-types">
            {COMMON_TYPES.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
        </Field>
      </div>

      <Field label="Quantity" required error={errors.quantity}>
        <Input
          type="number"
          min="1"
          step="1"
          value={form.quantity}
          onChange={(e) => set("quantity", e.target.value)}
          disabled={submitting}
          invalid={Boolean(errors.quantity)}
          className="sm:max-w-32"
        />
      </Field>

      <Field label="Description" hint="Optional notes">
        <Textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Grey three-seater sofa…"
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
          {initial ? "Save changes" : "Add furniture"}
        </Button>
      </div>
    </form>
  );
}
