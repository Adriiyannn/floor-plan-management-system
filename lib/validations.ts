import type {
  Equipment,
  Floor,
  Furniture,
  Project,
  Room,
} from "@/types";

export type ValidationErrors = Record<string, string>;

/** Returns the first non-empty error message, or undefined. */
function pick(...messages: Array<string | undefined>): string | undefined {
  return messages.find((m) => m && m.trim().length > 0);
}

function requireText(value: unknown, label: string): string | undefined {
  if (typeof value !== "string" || value.trim().length === 0) {
    return `${label} is required`;
  }
  return undefined;
}

function requireNumber(
  value: unknown,
  label: string,
  opts: { min?: number; integer?: boolean } = {},
): string | undefined {
  const n = typeof value === "string" ? parseFloat(value) : (value as number);
  if (value === "" || value === null || value === undefined || Number.isNaN(n)) {
    return `${label} must be a number`;
  }
  if (opts.integer && !Number.isInteger(n)) {
    return `${label} must be a whole number`;
  }
  if (opts.min !== undefined && n < opts.min) {
    return `${label} must be at least ${opts.min}`;
  }
  return undefined;
}

export function validateProject(data: Partial<Project>): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = pick(
    requireText(data.project_name, "Project name"),
    (data.project_name && data.project_name.trim().length > 80
      ? "Project name must be 80 characters or fewer"
      : undefined),
  );
  if (name) errors.project_name = name;

  const building = requireText(data.building_name, "Building name");
  if (building) errors.building_name = building;

  const location = requireText(data.location, "Location");
  if (location) errors.location = location;

  if (!data.status) errors.status = "Status is required";
  return errors;
}

export function validateFloor(data: Partial<Floor>): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!data.project_id) errors.project_id = "Project is required";
  const name = requireText(data.floor_name, "Floor name");
  if (name) errors.floor_name = name;

  const num = requireNumber(data.floor_number, "Floor number", {
    integer: true,
  });
  if (num) errors.floor_number = num;

  const area = requireNumber(data.total_area, "Total area", { min: 0 });
  if (area) errors.total_area = area;
  return errors;
}

export function validateRoom(data: Partial<Room>): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!data.floor_id) errors.floor_id = "Floor is required";

  const name = requireText(data.room_name, "Room name");
  if (name) errors.room_name = name;

  if (!data.room_type) errors.room_type = "Room type is required";

  const area = requireNumber(data.room_area, "Room area", { min: 0 });
  if (area) errors.room_area = area;

  const length = requireNumber(data.length, "Length", { min: 0.1 });
  if (length) errors.length = length;

  const width = requireNumber(data.width, "Width", { min: 0.1 });
  if (width) errors.width = width;
  return errors;
}

export function validateFurniture(data: Partial<Furniture>): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!data.room_id) errors.room_id = "Room is required";

  const name = requireText(data.furniture_name, "Furniture name");
  if (name) errors.furniture_name = name;

  const type = requireText(data.furniture_type, "Furniture type");
  if (type) errors.furniture_type = type;

  const qty = requireNumber(data.quantity, "Quantity", {
    min: 1,
    integer: true,
  });
  if (qty) errors.quantity = qty;
  return errors;
}

export function validateEquipment(data: Partial<Equipment>): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!data.room_id) errors.room_id = "Room is required";

  const name = requireText(data.equipment_name, "Equipment name");
  if (name) errors.equipment_name = name;

  const type = requireText(data.equipment_type, "Equipment type");
  if (type) errors.equipment_type = type;

  const qty = requireNumber(data.quantity, "Quantity", {
    min: 1,
    integer: true,
  });
  if (qty) errors.quantity = qty;

  if (!data.condition) errors.condition = "Condition is required";
  return errors;
}
