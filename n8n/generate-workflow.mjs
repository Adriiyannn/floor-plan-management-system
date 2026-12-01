// ---------------------------------------------------------------------------
// Generates n8n/floor-plan-management-api.json
//
// The workflow is the single "Floor Plan Management API" entry point for the
// whole application. One webhook accepts { table, action, data?, id? } and
// routes it to the right Supabase operation for any of the five tables.
//
//   Webhook → Validate Request → IF ok ─┬─ Build Payload → Switch(action)
//                                       │      ├─ create → Supabase create
//                                       │      ├─ read   → Supabase get many
//                                       │      ├─ update → Supabase update
//                                       │      └─ delete → Supabase delete
//                                       │                 └─ Format Response
//                                       └──────────────────────┘  (validation
//                                                                  errors)
//                                                          → Respond to Webhook
//
// Run with: node n8n/generate-workflow.mjs
// ---------------------------------------------------------------------------

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// Must match the id of the Supabase credential created in n8n
// (see README → "Create the Supabase credential").
const SUPABASE_CREDENTIAL_ID = "supabase-floor-plan-api";
const SUPABASE_CREDENTIAL_NAME = "Supabase (Floor Plan API)";

const VALIDATE_REQUEST_CODE = `
// ---------------------------------------------------------------------------
// Validate the incoming webhook payload.
// Input : { body, headers, params, query } produced by the Webhook node.
// Output: { status, table, action, id, data, errors }
// ---------------------------------------------------------------------------

const TABLES = ['projects', 'floors', 'rooms', 'furniture', 'equipment'];
const ACTIONS = ['create', 'read', 'update', 'delete'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COLUMNS = {
  projects: ['project_name', 'building_name', 'location', 'description', 'status'],
  floors: ['project_id', 'floor_name', 'floor_number', 'floor_description', 'total_area'],
  rooms: ['floor_id', 'room_name', 'room_type', 'room_area', 'length', 'width', 'description', 'layout_x', 'layout_y', 'layout_width', 'layout_height'],
  furniture: ['room_id', 'furniture_name', 'furniture_type', 'quantity', 'description'],
  equipment: ['room_id', 'equipment_name', 'equipment_type', 'quantity', 'condition'],
};

const REQUIRED_ON_CREATE = {
  projects: ['project_name'],
  floors: ['project_id', 'floor_name', 'floor_number'],
  rooms: ['floor_id', 'room_name'],
  furniture: ['room_id', 'furniture_name'],
  equipment: ['room_id', 'equipment_name'],
};

const ENUMS = {
  status: ['Planning', 'In Progress', 'Completed', 'On Hold'],
  room_type: ['Living Room', 'Bedroom', 'Kitchen', 'Bathroom', 'Dining Room', 'Office', 'Hallway', 'Storage', 'Meeting Room', 'Reception', 'Server Room', 'Other'],
  condition: ['New', 'Good', 'Fair', 'Poor', 'Needs Repair'],
};

const INTEGER_FIELDS = ['floor_number', 'quantity'];
const NUMBER_FIELDS = ['total_area', 'room_area', 'length', 'width', 'layout_x', 'layout_y', 'layout_width', 'layout_height'];

const input = $input.first() ? $input.first().json : {};
const body = input.body && typeof input.body === 'object' && !Array.isArray(input.body) ? input.body : {};

const errors = [];

const table = typeof body.table === 'string' ? body.table.trim().toLowerCase() : '';
const action = typeof body.action === 'string' ? body.action.trim().toLowerCase() : '';
const rawId = body.id === undefined || body.id === null ? '' : String(body.id).trim();
const rawData = body.data;

if (!table) {
  errors.push('Missing required field "table".');
} else if (!TABLES.includes(table)) {
  errors.push('Unknown table "' + table + '". Allowed tables: ' + TABLES.join(', ') + '.');
}

if (!action) {
  errors.push('Missing required field "action".');
} else if (!ACTIONS.includes(action)) {
  errors.push('Unknown action "' + action + '". Allowed actions: ' + ACTIONS.join(', ') + '.');
}

if (rawId && !UUID_RE.test(rawId)) {
  errors.push('Field "id" must be a valid UUID.');
}

if ((action === 'update' || action === 'delete') && !rawId) {
  errors.push('Action "' + (action || '?') + '" requires an "id".');
}

let data = null;
if (action === 'create' || action === 'update') {
  if (rawData === undefined || rawData === null || typeof rawData !== 'object' || Array.isArray(rawData)) {
    errors.push('Action "' + (action || '?') + '" requires a "data" object.');
  } else {
    data = {};
    for (const key of Object.keys(rawData)) {
      data[key] = rawData[key];
    }
    if (Object.keys(data).length === 0) {
      errors.push('Action "' + action + '" requires at least one field inside "data".');
    }
  }
}

if (table && COLUMNS[table] && data) {
  const allowed = COLUMNS[table];

  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) {
      errors.push('Column "' + key + '" does not exist on table "' + table + '". Allowed columns: ' + allowed.join(', ') + '.');
      delete data[key];
    }
  }

  if (action === 'create') {
    for (const field of REQUIRED_ON_CREATE[table]) {
      const value = data[field];
      if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
        errors.push('Field "' + field + '" is required to create a record in "' + table + '".');
      }
    }
  }

  for (const field of Object.keys(ENUMS)) {
    const value = data[field];
    if (value !== undefined && value !== null && value !== '' && !ENUMS[field].includes(String(value))) {
      errors.push('Field "' + field + '" must be one of: ' + ENUMS[field].join(', ') + '.');
    }
  }

  for (const field of ['project_id', 'floor_id', 'room_id']) {
    const value = data[field];
    if (value !== undefined && value !== null && value !== '' && !UUID_RE.test(String(value))) {
      errors.push('Field "' + field + '" must be a valid UUID.');
    }
  }

  for (const field of INTEGER_FIELDS.concat(NUMBER_FIELDS)) {
    if (!Object.prototype.hasOwnProperty.call(data, field)) continue;
    const value = data[field];
    if (value === '' || value === null || value === undefined) {
      delete data[field];
      continue;
    }
    const numeric = typeof value === 'number' ? value : Number(String(value).trim());
    if (!Number.isFinite(numeric)) {
      errors.push('Field "' + field + '" must be a number.');
      continue;
    }
    if (INTEGER_FIELDS.includes(field) && !Number.isInteger(numeric)) {
      errors.push('Field "' + field + '" must be a whole number.');
      continue;
    }
    if (numeric < 0 || (field === 'quantity' && numeric < 1)) {
      errors.push('Field "' + field + '" must be ' + (field === 'quantity' ? 'at least 1' : 'zero or greater') + '.');
      continue;
    }
    data[field] = numeric;
  }
}

return [{
  json: {
    status: errors.length === 0 ? 'ok' : 'error',
    table: table || null,
    action: action || null,
    id: rawId || null,
    data: data,
    errors: errors,
  },
}];
`.trim();

const BUILD_PAYLOAD_CODE = `
// ---------------------------------------------------------------------------
// Turn the validated request into the exact row the Supabase node will write.
// The three __-prefixed keys are stripped again by "Inputs to Ignore" on the
// Supabase nodes; they exist only so the routing / response nodes can read
// table, action and id.
// ---------------------------------------------------------------------------

const request = $('Validate Request').first().json;
const source = request.data && typeof request.data === 'object' ? request.data : {};

const row = {};
for (const key of Object.keys(source)) {
  const value = source[key];
  if (value === undefined || value === null) continue;
  row[key] = value;
}

return [{
  json: {
    ...row,
    __table: request.table,
    __action: request.action,
    __id: request.id || '',
  },
}];
`.trim();

const FORMAT_RESPONSE_CODE = `
// ---------------------------------------------------------------------------
// Normalise every possible outcome into ONE response shape:
//   { success, statusCode, table, action, id, data, message, error? }
// Reached from: validation failure, Supabase failure, routing fallback and
// the four successful Supabase branches.
// ---------------------------------------------------------------------------

let request = {
  status: 'error',
  table: null,
  action: null,
  id: null,
  errors: ['Unable to read the original request.'],
};

try {
  request = $('Validate Request').first().json;
} catch (e) {
  // keep the fallback above
}

const items = $input.all();

const base = {
  table: request.table === undefined ? null : request.table,
  action: request.action === undefined ? null : request.action,
  id: request.id === undefined ? null : request.id,
};

// 1. Payload never passed validation → 400.
if (request.status !== 'ok') {
  const message = Array.isArray(request.errors) && request.errors.length > 0
    ? request.errors.join(' ')
    : 'The request payload is invalid.';
  return [{ json: { success: false, statusCode: 400, ...base, data: [], message: message, error: message } }];
}

// 2. Supabase (or credential) failure -> 500.
//
//    The Supabase node has continueOnFail enabled, so it never throws: it folds
//    the failure into an output item carrying { error: description }. When the
//    error has no description (NodeOperationError cases such as a missing
//    credential) the key vanishes during JSON round-trip, leaving an empty
//    payload. Both shapes are handled below.
let failure = null;
for (const item of items) {
  if (!item) continue;
  if (item.error) {
    failure = item.error;
    break;
  }
  const json = item.json;
  if (json && typeof json.error === 'string' && json.error.trim() !== '') {
    failure = json.error;
    break;
  }
  if (json && json.error && typeof json.error === 'object' && json.error.message) {
    failure = json.error.message;
    break;
  }
}

if (failure !== null) {
  const message = (typeof failure === 'string' && failure)
    || (typeof failure === 'object' && failure.message)
    || (typeof failure === 'object' && failure.description)
    || 'The database request failed. Open the n8n execution log for details.';
  return [{ json: { success: false, statusCode: 500, ...base, data: [], message: message, error: message } }];
}

// 3. The action never reached a Supabase node -> 500.
const unrouted = items.find((item) => item && item.json && item.json.__action !== undefined);
if (unrouted) {
  const message = 'No database handler ran for action "' + unrouted.json.__action + '" on table "' + unrouted.json.__table + '".';
  return [{ json: { success: false, statusCode: 500, ...base, data: [], message: message, error: message } }];
}

// 4. Rows. Every real row carries the uuid primary key "id".
const rows = items
  .filter((item) => item && item.json && typeof item.json === 'object' && item.json.id !== undefined)
  .map((item) => item.json);

if (rows.length > 0) {
  const message = request.action === 'read'
    ? 'Retrieved ' + rows.length + ' record(s).'
    : request.action === 'delete'
      ? 'Deleted ' + rows.length + ' record(s).'
      : request.action === 'create' ? 'Record created.' : 'Record updated.';
  return [{ json: { success: true, statusCode: 200, ...base, data: rows, message: message } }];
}

// 5. No rows at all - either the table really is empty, or the database call
//    failed and n8n reduced the failure to an empty payload (step 2's
//    description-less case). The two are still distinguishable:
//      * the placeholder added by "Always Output Data" for a zero-row result
//        carries an ARRAY pairedItem;
//      * an item emitted by the Supabase node itself carries an OBJECT
//        pairedItem ({ item: 0 }) - see constructExecutionMetaData.
//    So a node-emitted item with no "id" can only be a failed database call.
const emittedBySupabase = items.some(
  (item) => item && item.pairedItem !== undefined && !Array.isArray(item.pairedItem),
);

if (emittedBySupabase) {
  const message = 'The database request failed. Check the Supabase credential and table name in n8n, then check the n8n execution log for details.';
  return [{ json: { success: false, statusCode: 500, ...base, data: [], message: message, error: message } }];
}

// 6. Genuine empty result.
let message;
if (request.action === 'read') {
  message = 'Retrieved 0 record(s).';
} else if (request.action === 'delete') {
  message = 'Deleted 0 record(s).';
} else if (request.action === 'create') {
  message = 'Record created.';
} else {
  message = 'Record updated.';
}

return [{ json: { success: true, statusCode: 200, ...base, data: [], message: message } }];
`.trim();

const stringEquals = (leftValue, rightValue, id) => ({
  options: { caseSensitive: false, leftValue: "", typeValidation: "strict", version: 3 },
  conditions: [
    {
      id,
      leftValue,
      rightValue,
      operator: { type: "string", operation: "equals" },
    },
  ],
  combinator: "and",
});

const supabaseNode = (name, position, parameters) => ({
  parameters,
  id: `supabase-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
  name,
  type: "n8n-nodes-base.supabase",
  typeVersion: 1,
  position,
  // continueOnFail must be ON (via onError) or a database error aborts the
  // execution before "Format Response" can run, and a responseNode-mode webhook
  // then answers with an empty body. With it on, the Supabase node folds the
  // failure into an output item instead - "Format Response" detects that item
  // and turns it into a real 500.
  onError: "continueRegularOutput",
  // Zero-row reads/deletes must still reach the response node, so output 0
  // always carries at least a placeholder item.
  alwaysOutputData: true,
  credentials: {
    supabaseApi: {
      id: SUPABASE_CREDENTIAL_ID,
      name: SUPABASE_CREDENTIAL_NAME,
    },
  },
});

// Fail-fast: only the regular output exists (no error output without onError).
const bothOutputsTo = (node) => [[{ node, type: "main", index: 0 }]];

const workflow = {
  id: "floorPlanManagementApi01",
  name: "Floor Plan Management API",
  nodes: [
    {
      parameters: {
        httpMethod: "POST",
        path: "floor-plan-api",
        responseMode: "responseNode",
        options: {},
      },
      id: "a1000000-0000-4000-8000-000000000001",
      name: "Webhook",
      type: "n8n-nodes-base.webhook",
      typeVersion: 2.1,
      position: [-200, 340],
      webhookId: "6f1c8e2a-3b4d-4c5e-9a7b-1d2e3f4a5b6c",
    },
    {
      parameters: {
        mode: "runOnceForAllItems",
        language: "javaScript",
        jsCode: VALIDATE_REQUEST_CODE,
      },
      id: "a1000000-0000-4000-8000-000000000002",
      name: "Validate Request",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [40, 340],
    },
    {
      parameters: {
        conditions: stringEquals("={{ $json.status }}", "ok", "if-status-ok"),
        options: {},
      },
      id: "a1000000-0000-4000-8000-000000000003",
      name: "Request Valid?",
      type: "n8n-nodes-base.if",
      typeVersion: 2.3,
      position: [300, 340],
    },
    {
      parameters: {
        mode: "runOnceForAllItems",
        language: "javaScript",
        jsCode: BUILD_PAYLOAD_CODE,
      },
      id: "a1000000-0000-4000-8000-000000000004",
      name: "Build Payload",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [560, 200],
    },
    {
      parameters: {
        mode: "rules",
        rules: {
          values: [
            { outputKey: "create", conditions: stringEquals("={{ $json.__action }}", "create", "sw-create") },
            { outputKey: "read", conditions: stringEquals("={{ $json.__action }}", "read", "sw-read") },
            { outputKey: "update", conditions: stringEquals("={{ $json.__action }}", "update", "sw-update") },
            { outputKey: "delete", conditions: stringEquals("={{ $json.__action }}", "delete", "sw-delete") },
          ],
        },
        options: {
          fallbackOutput: "extra",
          renameFallbackOutput: "Unexpected action",
        },
      },
      id: "a1000000-0000-4000-8000-000000000005",
      name: "Route by Action",
      type: "n8n-nodes-base.switch",
      typeVersion: 3.4,
      position: [820, 200],
    },
    supabaseNode("Create Row", [1080, -60], {
      resource: "row",
      operation: "create",
      tableId: "={{ $json.__table }}",
      dataToSend: "autoMapInputData",
      inputsToIgnore: "__table,__action,__id",
    }),
    supabaseNode("Read Rows", [1080, 80], {
      resource: "row",
      operation: "getAll",
      tableId: "={{ $json.__table }}",
      returnAll: true,
      filterType: "none",
      orderBy: "created_at.desc",
    }),
    supabaseNode("Update Row", [1080, 220], {
      resource: "row",
      operation: "update",
      tableId: "={{ $json.__table }}",
      filterType: "string",
      filterString: "={{ 'id=eq.' + $json.__id }}",
      dataToSend: "autoMapInputData",
      inputsToIgnore: "__table,__action,__id",
    }),
    supabaseNode("Delete Row", [1080, 360], {
      resource: "row",
      operation: "delete",
      tableId: "={{ $json.__table }}",
      filterType: "string",
      filterString: "={{ 'id=eq.' + $json.__id }}",
    }),
    {
      parameters: {
        mode: "runOnceForAllItems",
        language: "javaScript",
        jsCode: FORMAT_RESPONSE_CODE,
      },
      id: "a1000000-0000-4000-8000-000000000010",
      name: "Format Response",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [1340, 200],
    },
    {
      parameters: {
        respondWith: "firstIncomingItem",
        options: {
          responseCode: "={{ $json.statusCode }}",
        },
      },
      id: "a1000000-0000-4000-8000-000000000011",
      name: "Respond to Request",
      type: "n8n-nodes-base.respondToWebhook",
      typeVersion: 1.5,
      position: [1600, 200],
    },
  ],
  connections: {
    Webhook: {
      main: [[{ node: "Validate Request", type: "main", index: 0 }]],
    },
    "Validate Request": {
      main: [[{ node: "Request Valid?", type: "main", index: 0 }]],
    },
    "Request Valid?": {
      main: [
        [{ node: "Build Payload", type: "main", index: 0 }],
        [{ node: "Format Response", type: "main", index: 0 }],
      ],
    },
    "Build Payload": {
      main: [[{ node: "Route by Action", type: "main", index: 0 }]],
    },
    "Route by Action": {
      main: [
        [{ node: "Create Row", type: "main", index: 0 }],
        [{ node: "Read Rows", type: "main", index: 0 }],
        [{ node: "Update Row", type: "main", index: 0 }],
        [{ node: "Delete Row", type: "main", index: 0 }],
        [{ node: "Format Response", type: "main", index: 0 }],
      ],
    },
    "Create Row": { main: bothOutputsTo("Format Response") },
    "Read Rows": { main: bothOutputsTo("Format Response") },
    "Update Row": { main: bothOutputsTo("Format Response") },
    "Delete Row": { main: bothOutputsTo("Format Response") },
    "Format Response": {
      main: [[{ node: "Respond to Request", type: "main", index: 0 }]],
    },
  },
  settings: {
    executionOrder: "v1",
  },
  active: false,
  pinData: {},
};

mkdirSync(here, { recursive: true });
const outFile = join(here, "floor-plan-management-api.json");
writeFileSync(outFile, JSON.stringify(workflow, null, 2) + "\n", "utf8");
console.log(`Wrote ${outFile}`);
