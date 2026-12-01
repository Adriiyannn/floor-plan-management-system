// Lists stored n8n credentials (names/types only - never prints secrets).
//
//   node n8n/list-credentials.mjs

import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { join } from "node:path";

const db = new DatabaseSync(join(homedir(), ".n8n", "database.sqlite"), { readOnly: true });

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE '%credential%'")
  .all();
console.log(
  "credential tables:",
  tables.map((t) => t.name).join(", "),
);

if (tables.some((t) => t.name === "credentials_entity")) {
  const rows = db.prepare("SELECT id, name, type FROM credentials_entity").all();
  console.log(`\nStored credentials (${rows.length}):`);
  for (const r of rows) console.log(`  - ${r.name}  [${r.type}]  id=${r.id}`);
  if (rows.length === 0) console.log("  (none)");
}
