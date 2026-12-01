// Reads the latest execution of the Floor Plan workflow straight out of n8n's
// SQLite database and prints, per node, the JSON that actually flowed through.
// Useful because the n8n UI collapses node output data behind extra clicks.
//
//   node n8n/inspect-execution.mjs [executionId]

import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { join } from "node:path";

const dbPath = join(homedir(), ".n8n", "database.sqlite");
const db = new DatabaseSync(dbPath, { readOnly: true });

const wantedId = process.argv[2];

const exec = wantedId
  ? db.prepare("SELECT id, status FROM execution_entity WHERE id = ?").get(wantedId)
  : db
      .prepare(
        `SELECT e.id, e.status
           FROM execution_entity e
           JOIN workflow_entity w ON w.id = e.workflowId
          WHERE w.name = 'Floor Plan Management API'
          ORDER BY e.id DESC LIMIT 1`,
      )
      .get();

if (!exec) {
  console.log("No matching execution found.");
  process.exit(0);
}

console.log(`Execution #${exec.id}  status=${exec.status}`);

const row = db.prepare("SELECT data FROM execution_data WHERE executionId = ?").get(exec.id);
if (!row) {
  console.log("No execution_data row.");
  process.exit(0);
}

const data = JSON.parse(row.data);
const runData = data.data?.resultData?.runData ?? {};

for (const nodeName of Object.keys(runData)) {
  const runs = runData[nodeName];
  runs.forEach((run, i) => {
    const out = run.data?.main ?? null;
    const err = run.error ? ` ERROR: ${run.error.message}` : "";
    console.log(`\n=== ${nodeName}${runs.length > 1 ? ` [run ${i}]` : ""}${err}`);
    if (!out) {
      console.log("  (no main output)");
      return;
    }
    out.forEach((branch, bi) => {
      if (!branch || branch.length === 0) {
        console.log(`  output ${bi}: (empty)`);
        return;
      }
      branch.forEach((item, ii) => {
        const json = item.json ?? {};
        const text = JSON.stringify(json);
        console.log(
          `  output ${bi} item ${ii}: ${text.length > 700 ? text.slice(0, 700) + "..." : text}`,
        );
      });
    });
  });
}
