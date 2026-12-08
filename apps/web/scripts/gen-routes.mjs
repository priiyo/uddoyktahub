// Lists every App Router page as a route pattern, for the in-app coverage page.
// Run: node scripts/gen-routes.mjs  (writes src/data/trace/routes.json)
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const root = "src/app";
const out = [];
function walk(dir, segs) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, e.startsWith("(") ? segs : [...segs, e]);
    else if (e === "page.tsx") out.push("/" + segs.join("/"));
  }
}
walk(root, []);
out.sort();
writeFileSync("src/data/trace/routes.json", JSON.stringify(out, null, 0) + "\n");
console.log(`${out.length} routes`);
