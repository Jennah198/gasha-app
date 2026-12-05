/** Lists every English UI string passed to tx()/t() and reports which lack an Afaan Oromo translation.
 *   npx tsx scripts/i18n-strings.ts [--missing]  */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { OM } from "../src/lib/om";
const files: string[] = [];
const walk = (d: string) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(p)) files.push(p); });
walk("src");
const strs = new Set<string>();
const re = /tx\(\s*(["`])((?:\\.|(?!\1).)*)\1\s*,/g;
for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(re)) strs.add(m[2].replace(/\\"/g, '"').replace(/\\'/g, "'"));
const missing = [...strs].filter((s) => !(s in OM));
if (process.argv.includes("--missing")) missing.forEach((s) => console.log(JSON.stringify(s)));
console.log(`\nAfaan Oromo coverage: ${strs.size - missing.length}/${strs.size} inline strings`);
