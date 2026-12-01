"use client";

import { useState } from "react";
import {
  EQUIPMENT_CONDITIONS,
  type Equipment,
  type EquipmentCondition,
  type Room,
} from "@/types";
import { validateEquipment, type ValidationErrors } from "@/lib/validations";
import { Field, Input, Select } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";

const COMMON_TYPES = [
  "Appliance",
  "Climate",
  "Electronics",
  "IT",
  "Medical",
  "Safety",
  "Other",
];

interface EquipmentFormProps {
  rooms: Room[];
  roomLabel: (roomId: string) => string;
  initial?: Equipment | null;
  submitting?: boolean;
  onSubmit: (data: Partial<Equipment>) => Promise<void>;
  onCancel: () => void;
}

/** Create / edit form for an equipment item assigned to a room. */
export function EquipmentForm({
  rooms,
  roomLabel,
  initial,
  submitting = false,
  onSubmit,
  onCancel,
}: EquipmentFormProps) {
  const [form, setForm] = useState({
    room_id: initial?.room_id ?? "",
    equipment_name: initial?.equipment_name ?? "",
    equipment_type: initial?.equipment_type ?? "",
    quantity: initial?.quantity !== undefined ? String(initial.quantity) : "1",
    condition: (initial?.condition ?? "New") as EquipmentCondition,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const validation = validateEquipment({
      ...form,
      quantity: form.quantity === "" ? NaN : Number(form.quantity),
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    await onSubmit({
      room_id: form.room_id,
      equipment_name: form.equipment_name.trim(),
      equipment_type: form.equipment_type.trim(),
      quantity: Number(form.quantity),
      condition: form.condition,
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
        <Field label="Equipment name" required error={errors.equipment_name}>
          <Input
            value={form.equipment_name}
            onChange={(e) => set("equipment_name", e.target.value)}
            placeholder="Air Conditioner"
            invalid={Boolean(errors.equipment_name)}
            disabled={submitting}
          />
        </Field>
        <Field label="Equipment type" required error={errors.equipment_type}>
          <Input
            value={form.equipment_type}
            onChange={(e) => set("equipment_type", e.target.value)}
            placeholder="Climate"
            list="equipment-types"
            invalid={Boolean(errors.equipment_type)}
            disabled={submitting}
          />
          <datalist id="equipment-types">
            {COMMON_TYPES.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Quantity" required error={errors.quantity}>
          <Input
            type="number"
            min="1"
            step="1"
            value={form.quantity}
            onChange={(e) => set("quantity", e.target.value)}
            disabled={submitting}
            invalid={Boolean(errors.quantity)}
          />
        </Field>
        <Field label="Condition" required error={errors.condition}>
          <Select
            value={form.condition}
            onChange={(e) => set("condition", e.target.value)}
            disabled={submitting}
          >
            {EQUIPMENT_CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {condition}
              </option>
            ))}
          </Select>
        </Field>
      </div>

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
          {initial ? "Save changes" : "Add equipment"}
        </Button>
      </div>
    </form>
  );
}
