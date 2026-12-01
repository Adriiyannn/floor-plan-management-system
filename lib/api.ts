// ---------------------------------------------------------------------------
// Centralized API service.
//
// EVERY database operation is performed by sending a JSON payload to the
// unified n8n webhook. Next.js never talks to Supabase directly and no
// database credentials exist in this codebase.
// ---------------------------------------------------------------------------

import type { Action, ApiResponse, Table, TableRows } from "@/types";

/**
 * Public webhook URL (test endpoint while the n8n workflow is in draft,
 * production endpoint once activated).
 */
export const WEBHOOK_URL =
  process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL ??
  "http://localhost:5678/webhook-test/floor-plan-api";

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Low level request helper. Throws `ApiError` for network failures and for
 * responses whose JSON payload reports `success: false`.
 */
export async function apiRequest<T = unknown>(
  table: Table,
  action: Action,
  data?: Record<string, unknown>,
  id?: string,
): Promise<ApiResponse<T>> {
  let response: Response;

  try {
    response = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ table, action, data, id }),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the n8n webhook. Make sure n8n is running and the workflow is active.",
    );
  }

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const message =
      payload?.error ??
      payload?.message ??
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return payload;
}

/** Inserts a record and returns the created row. */
export async function createRecord<K extends Table>(
  table: K,
  data: Record<string, unknown>,
): Promise<TableRows[K]> {
  const res = await apiRequest<TableRows[K]>(table, "create", data);
  const rows = Array.isArray(res.data) ? res.data[0] : res.data;
  if (!rows) throw new ApiError(`${table} was not created`);
  return rows;
}

/** Reads all records of a table (the workflow returns an array). */
export async function getRecords<K extends Table>(
  table: K,
): Promise<TableRows[K][]> {
  const res = await apiRequest<TableRows[K][]>(table, "read");
  if (!Array.isArray(res.data)) return [];
  return res.data;
}

/** Updates a record by id and returns the updated row. */
export async function updateRecord<K extends Table>(
  table: K,
  id: string,
  data: Record<string, unknown>,
): Promise<TableRows[K] | null> {
  const res = await apiRequest<TableRows[K][]>(table, "update", data, id);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.length > 0 ? rows[0] : null;
}

/** Deletes a record by id. */
export async function deleteRecord(table: Table, id: string): Promise<void> {
  await apiRequest(table, "delete", undefined, id);
}

/** Reads a single record by id, or null when it does not exist. */
export async function getRecord<K extends Table>(
  table: K,
  id: string,
): Promise<TableRows[K] | null> {
  const rows = await getRecords(table);
  return rows.find((row) => row.id === id) ?? null;
}
