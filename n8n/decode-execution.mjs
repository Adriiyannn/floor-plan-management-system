// Decodes n8n's execution_data payload.
//
// n8n stores execution data in a "string-deduplicated" form: the payload is a
// flat array, and any string value that looks like an array index is really a
// pointer back into that same array. e.g.
//
//   [ { "runData": "6", "lastNodeExecuted": "8" }, {}, ..., { "Webhook": [...] } ]
//                                              \--> index 6, index 8
//
//   node n8n/decode-execution.mjs [executionId]

import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { join } from "node:path";

const db = new DatabaseSync(join(homedir(), ".n8n", "database.sqlite"), { readOnly: true });

const REF = /^\d+$/;

function decode(node, seen = new Set()) {
  if (typeof node === "string") {
    if (!REF.test(node)) return node;
    const idx = Number(node);
    if (seen.has(idx)) return `[circular:${idx}]`;
    if (idx < 0 || idx >= root.length) return node;
    seen.add(idx);
    const resolved = decode(root[idx], seen);
    seen.delete(idx);
    return resolved;
  }
  if (Array.isArray(node)) return node.map((n) => decode(n, seen));
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = decode(v, seen);
    return out;
  }
  return node;
}

let root;

const wantedId = process.argv[2];
const exec = wantedId
  ? db.prepare("SELECT id, status FROM execution_entity WHERE id = ?").get(wantedId)
  : db
      .prepare(
        `SELECT e.id, e.status FROM execution_entity e
           JOIN workflow_entity w ON w.id = e.workflowId
          WHERE w.name = 'Floor Plan Management API'
          ORDER BY e.id DESC LIMIT 1`,
      )
      .get();

if (!exec) {
  console.log("No execution found.");
  process.exit(0);
}

const row = db.prepare("SELECT data FROM execution_data WHERE executionId = ?").get(exec.id);
root = JSON.parse(row.data);

const data = decode(root[0]);
const runData = data?.resultData?.runData ?? {};

console.log(`Execution #${exec.id} status=${exec.status} lastNode=${data?.resultData?.lastNodeExecuted}`);
if (data?.resultData?.error) {
  console.log(`WORKFLOW ERROR: ${data.resultData.error.message}`);
}

for (const [name, runs] of Object.entries(runData)) {
  runs.forEach((run, i) => {
    const tag = runs.length > 1 ? `${name}[${i}]` : name;
    if (run.error) console.log(`\n### ${tag}  ERROR: ${run.error.message}`);
    const branches = run.data?.main;
    if (!branches) {
      console.log(`\n### ${tag}  (no main output)`);
      return;
    }
    branches.forEach((branch, bi) => {
      if (!branch || branch.length === 0) {
        console.log(`\n### ${tag} -> output ${bi}: (empty)`);
        return;
      }
      branch.forEach((item, ii) => {
        const text = JSON.stringify(item.json ?? {});
        const err = item.error ? ` [TOP-LEVEL ERROR: ${item.error.message ?? item.error}]` : "";
        console.log(
          `\n### ${tag} -> output ${bi} item ${ii}${err}\n${text.length > 900 ? text.slice(0, 900) + "..." : text}`,
        );
      });
    });
  });
}
