// Fails the build when the bundle grows past its budget (gzip sizes, as HACS serves .gz files).
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

// Entry file: loaded on every dashboard. Chunk: the largest lazily loaded file.
// Total: everything a user downloads once after installing (all chart types + editor).
const BUDGET_ENTRY_KB = 25;
// 210: the shared ECharts file also carries the helpers that the optional chart types have in common.
const BUDGET_CHUNK_KB = 210;
const BUDGET_TOTAL_KB = 450;

const files = readdirSync("dist").filter((f) => f.endsWith(".js"));
let total = 0;
let failed = false;
const rows = [];
for (const f of files) {
  const kb = gzipSync(readFileSync(`dist/${f}`), { level: 9 }).length / 1024;
  total += kb;
  rows.push(`| ${f} | ${kb.toFixed(1)} KB |`);
  if (f === "graphwerk-card.js" && kb > BUDGET_ENTRY_KB) {
    console.error(`Entry file is ${kb.toFixed(1)} KB gzip, budget ${BUDGET_ENTRY_KB} KB.`);
    failed = true;
  }
  if (f !== "graphwerk-card.js" && kb > BUDGET_CHUNK_KB) {
    console.error(`${f} is ${kb.toFixed(1)} KB gzip, budget per chunk ${BUDGET_CHUNK_KB} KB.`);
    failed = true;
  }
}
// Lazy files must not import the entry file: HACS loads it with ?v=…, the plain URL would load it twice.
for (const f of files) {
  if (f !== "graphwerk-card.js" && readFileSync(`dist/${f}`, "utf8").includes('"./graphwerk-card.js"')) {
    console.error(`${f} imports graphwerk-card.js directly; the card code would run twice.`);
    failed = true;
  }
}
if (total > BUDGET_TOTAL_KB) {
  console.error(`All files together are ${total.toFixed(1)} KB gzip, budget ${BUDGET_TOTAL_KB} KB.`);
  failed = true;
}
const table = ["| File | gzip |", "| --- | --- |", ...rows, `| **Total** | **${total.toFixed(1)} KB** |`].join("\n");
console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import("node:fs");
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Bundle size\n\n${table}\n`);
}
process.exit(failed ? 1 : 0);
