// Quick offline harness that exercises the three Code nodes of the generated
// workflow with mocked n8n helpers, so the routing/response logic is verified
// before n8n is even running.
//
//   node n8n/test-workflow-logic.mjs

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const workflow = JSON.parse(
  readFileSync(join(here, "floor-plan-management-api.json"), "utf8"),
);

const codeOf = (name) => {
  const node = workflow.nodes.find((n) => n.name === name);
  if (!node) throw new Error(`node not found: ${name}`);
  return node.parameters.jsCode;
};

/** Run one Code node against a single input item, with `$`/`$input` mocked. */
function runCode(nodeName, json, upstream = {}) {
  return runCodeItems(nodeName, [{ json }], upstream);
}

/** Run one Code node against explicit n8n items (json + pairedItem, etc.). */
function runCodeItems(nodeName, items, upstream = {}) {
  const script = new vm.Script(`(function () {\n${codeOf(nodeName)}\n})()`);
  const sandbox = {
    $input: {
      first: () => items[0],
      all: () => items,
      last: () => items[items.length - 1],
    },
    $: (name) => {
      if (name in upstream) return { first: () => ({ json: upstream[name] }) };
      throw new Error(`node ${name} not executed`);
    },
    Object,
    Array,
    Number,
    String,
    JSON,
    console,
  };
  const result = script.runInNewContext(sandbox, { timeout: 5000 });
  if (!Array.isArray(result) || result.length !== 1) {
    throw new Error(`${nodeName} must return exactly one item`);
  }
  return result[0].json;
}

let failures = 0;
const check = (label, actual, expected) => {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`  ok   ${label}`);
  } else {
    failures++;
    console.log(`  FAIL ${label}\n       expected ${e}\n       actual   ${a}`);
  }
};

const webhookItem = (body) => ({ json: { body, headers: {}, params: {}, query: {} } });

// ---------------------------------------------------------------- validate ---
console.log("Validate Request");

const v = (body) => runCode("Validate Request", webhookItem(body).json);

check(
  "accepts a valid create",
  v({ table: "projects", action: "create", data: { project_name: "Tower" } }).status,
  "ok",
);

check(
  "rejects an unknown table",
  v({ table: "nope", action: "read" }).errors,
  ['Unknown table "nope". Allowed tables: projects, floors, rooms, furniture, equipment.'],
);

check("rejects a missing action", v({ table: "projects" }).errors, [
  'Missing required field "action".',
]);

check(
  "rejects an unknown column",
  v({ table: "projects", action: "create", data: { project_name: "X", hacker: 1 } }).errors[0],
  'Column "hacker" does not exist on table "projects". Allowed columns: project_name, building_name, location, description, status.',
);

check(
  "requires project_name on create",
  v({ table: "projects", action: "create", data: { location: "here" } }).errors,
  ['Field "project_name" is required to create a record in "projects".'],
);

check(
  "rejects a non-uuid id",
  v({ table: "projects", action: "delete", id: "abc" }).errors,
  ['Field "id" must be a valid UUID.'],
);

check(
  "requires id for delete",
  v({ table: "projects", action: "delete" }).errors,
  ['Action "delete" requires an "id".'],
);

check(
  "coerces numeric strings and rejects text",
  (() => {
    const r = v({
      table: "rooms",
      action: "create",
      data: { floor_id: "33333333-3333-4333-8333-333333333301", room_name: "R", length: "4.5", width: "oops" },
    });
    return [r.data.length, r.errors];
  })(),
  [4.5, ['Field "width" must be a number.']],
);

check(
  "rejects an invalid enum value",
  v({ table: "projects", action: "create", data: { project_name: "X", status: "Done" } }).errors,
  ["Field \"status\" must be one of: Planning, In Progress, Completed, On Hold."],
);

check(
  "allows a partial layout update (no required fields)",
  v({
    table: "rooms",
    action: "update",
    id: "33333333-3333-4333-8333-333333333301",
    data: { layout_x: 1, layout_y: 2, layout_width: 5, layout_height: 4 },
  }).status,
  "ok",
);

// ----------------------------------------------------------- build payload ---
console.log("Build Payload");

const validRequest = v({
  table: "rooms",
  action: "update",
  id: "33333333-3333-4333-8333-333333333301",
  data: { layout_x: 1, layout_y: 2 },
});
check(
  "keeps columns and adds routing metadata",
  runCode("Build Payload", {}, { "Validate Request": validRequest }),
  { layout_x: 1, layout_y: 2, __table: "rooms", __action: "update", __id: "33333333-3333-4333-8333-333333333301" },
);

// -------------------------------------------------------- format response ---
console.log("Format Response");

const okRequest = v({ table: "projects", action: "read" });

check(
  "400 on validation failure",
  runCode("Format Response", { status: "error", table: "projects", action: null, id: null, errors: ["Missing required field \"table\"."] }, { "Validate Request": { status: "error", table: "projects", action: null, id: null, errors: ['Missing required field "table".'] } }).statusCode,
  400,
);

check(
  "500 on Supabase error item",
  runCode("Format Response", { error: "relation does not exist" }, { "Validate Request": okRequest }),
  { success: false, statusCode: 500, table: "projects", action: "read", id: null, data: [], message: "relation does not exist", error: "relation does not exist" },
);

check(
  "500 when no handler ran",
  runCode("Format Response", { __table: "projects", __action: "read", __id: "" }, { "Validate Request": okRequest }).statusCode,
  500,
);

check(
  "200 + rows on a successful read",
  runCode(
    "Format Response",
    { id: "11111111-1111-4111-8111-111111111101", project_name: "A" },
    { "Validate Request": okRequest },
  ),
  { success: true, statusCode: 200, table: "projects", action: "read", id: null, data: [{ id: "11111111-1111-4111-8111-111111111101", project_name: "A" }], message: "Retrieved 1 record(s)." },
);

check(
  "200 + empty data on a zero-row read",
  runCode("Format Response", {}, { "Validate Request": okRequest }),
  { success: true, statusCode: 200, table: "projects", action: "read", id: null, data: [], message: "Retrieved 0 record(s)." },
);

// The Supabase node runs with continueOnFail, so a database failure is folded
// into an output item instead of aborting the execution. n8n's "Always Output
// Data" placeholder (added only for a genuine zero-row result) carries an ARRAY
// pairedItem, while items the Supabase node emitted itself carry an OBJECT
// pairedItem - that difference is what tells the two empty payloads apart.
console.log("Format Response (empty vs failed)");

const okRequest2 = v({ table: "projects", action: "read" });

check(
  "200 on a genuine zero-row read (placeholder, array pairedItem)",
  runCodeItems(
    "Format Response",
    [{ json: {}, pairedItem: [{ item: 0, input: 0 }] }],
    { "Validate Request": okRequest2 },
  ).statusCode,
  200,
);

check(
  "500 when the Supabase node swallowed an error (object pairedItem, no id)",
  runCodeItems(
    "Format Response",
    [{ json: {}, pairedItem: { item: 0 } }],
    { "Validate Request": okRequest2 },
  ),
  { success: false, statusCode: 500, table: "projects", action: "read", id: null, data: [], message: "The database request failed. Check the Supabase credential and table name in n8n, then check the n8n execution log for details.", error: "The database request failed. Check the Supabase credential and table name in n8n, then check the n8n execution log for details." },
);

check(
  "500 when the swallowed error kept its description",
  runCodeItems(
    "Format Response",
    [{ json: { error: "relation \"nope\" does not exist" }, pairedItem: { item: 0 } }],
    { "Validate Request": okRequest2 },
  ).statusCode,
  500,
);

check(
  "200 + rows when the Supabase node returned data",
  runCodeItems(
    "Format Response",
    [
      { json: { id: "11111111-1111-4111-8111-111111111101", project_name: "A" }, pairedItem: { item: 0 } },
      { json: { id: "11111111-1111-4111-8111-111111111102", project_name: "B" }, pairedItem: { item: 1 } },
    ],
    { "Validate Request": okRequest2 },
  ).data.length,
  2,
);

check(
  "200 on a create that returned the new row",
  runCodeItems(
    "Format Response",
    [{ json: { id: "11111111-1111-4111-8111-111111111103", project_name: "New" }, pairedItem: { item: 0 } }],
    { "Validate Request": v({ table: "projects", action: "create", data: { project_name: "New" } }) },
  ),
  { success: true, statusCode: 200, table: "projects", action: "create", id: null, data: [{ id: "11111111-1111-4111-8111-111111111103", project_name: "New" }], message: "Record created." },
);

check(
  "500 when a create fails and leaves no id",
  runCodeItems(
    "Format Response",
    [{ json: {}, pairedItem: { item: 0 } }],
    { "Validate Request": v({ table: "projects", action: "create", data: { project_name: "New" } }) },
  ).statusCode,
  500,
);

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exitCode = failures === 0 ? 0 : 1;
