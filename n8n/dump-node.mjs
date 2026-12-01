// Dumps the raw run-data record for one node so we can see whether n8n recorded
// an error on it at all.
//
//   node n8n/dump-node.mjs "Read Rows" [executionId]

import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { join } from "node:path";

const REF = /^\d+$/;
let root;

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

const targetName = process.argv[2] ?? "Read Rows";
const wantedId = process.argv[3];

const db = new DatabaseSync(join(homedir(), ".n8n", "database.sqlite"), { readOnly: true });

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

const row = db.prepare("SELECT data FROM execution_data WHERE executionId = ?").get(exec.id);
root = JSON.parse(row.data);
const data = decode(root[0]);

const runs = data?.resultData?.runData?.[targetName];
if (!runs) {
  console.log(`Node "${targetName}" not found. Present nodes:`);
  console.log(Object.keys(data?.resultData?.runData ?? {}).join(", "));
  process.exit(0);
}

runs.forEach((run, i) => {
  console.log(`\n=== ${targetName} [run ${i}] keys: ${Object.keys(run).join(", ")}`);
  console.log(`executionStatus: ${run.executionStatus}`);
  if (run.error) console.log(`error: ${JSON.stringify(run.error)}`);
  if (run.inputOverride) console.log(`inputOverride: ${JSON.stringify(run.inputOverride)}`);
  const branches = run.data?.main;
  if (branches) {
    branches.forEach((b, bi) => {
      console.log(`main[${bi}]: ${b === null ? "null" : b.length + " item(s)"}`);
      (b ?? []).forEach((it, ii) => {
        console.log(`  item ${ii} keys=${Object.keys(it).join(",")} json=${JSON.stringify(it.json)}`);
      });
    });
  } else {
    console.log("data.main: absent");
  }
});
