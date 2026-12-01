// ---------------------------------------------------------------------------
// Shared domain types for the Floor Plan Management System
// ---------------------------------------------------------------------------

export type Table = "projects" | "floors" | "rooms" | "furniture" | "equipment";

export type Action = "create" | "read" | "update" | "delete";

export type ProjectStatus =
  | "Planning"
  | "In Progress"
  | "Completed"
  | "On Hold";

export type RoomType =
  | "Bedroom"
  | "Kitchen"
  | "Bathroom"
  | "Living Room"
  | "Office"
  | "Storage"
  | "Dining Room"
  | "Hallway"
  | "Meeting Room"
  | "Reception"
  | "Server Room"
  | "Other";

export type EquipmentCondition =
  | "New"
  | "Good"
  | "Fair"
  | "Poor"
  | "Needs Repair";

export const PROJECT_STATUSES: ProjectStatus[] = [
  "Planning",
  "In Progress",
  "Completed",
  "On Hold",
];

export const ROOM_TYPES: RoomType[] = [
  "Bedroom",
  "Kitchen",
  "Bathroom",
  "Living Room",
  "Office",
  "Storage",
  "Dining Room",
  "Hallway",
  "Meeting Room",
  "Reception",
  "Server Room",
  "Other",
];

export const EQUIPMENT_CONDITIONS: EquipmentCondition[] = [
  "New",
  "Good",
  "Fair",
  "Poor",
  "Needs Repair",
];

export interface Project {
  id: string;
  project_name: string;
  building_name: string;
  location: string;
  description: string;
  status: ProjectStatus;
  created_at: string;
}

export interface Floor {
  id: string;
  project_id: string;
  floor_name: string;
  floor_number: number;
  floor_description: string;
  total_area: number;
  created_at: string;
}

/** Room records also carry the visual layout used by the Floor Plan Viewer. */
export interface Room {
  id: string;
  floor_id: string;
  room_name: string;
  room_type: RoomType;
  room_area: number;
  length: number;
  width: number;
  description: string;
  /** Layout coordinates are stored in Supabase (meters, origin = top-left). */
  layout_x: number;
  layout_y: number;
  layout_width: number;
  layout_height: number;
  created_at: string;
}

export interface Furniture {
  id: string;
  room_id: string;
  furniture_name: string;
  furniture_type: string;
  quantity: number;
  description: string;
  created_at: string;
}

export interface Equipment {
  id: string;
  room_id: string;
  equipment_name: string;
  equipment_type: string;
  quantity: number;
  condition: EquipmentCondition;
  created_at: string;
}

/** Every record shares this base shape. */
export interface BaseEntity {
  id: string;
  created_at: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

/** Convenience map from table name to its row type. */
export interface TableRows {
  projects: Project;
  floors: Floor;
  rooms: Room;
  furniture: Furniture;
  equipment: Equipment;
}
