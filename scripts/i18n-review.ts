/** Writes every UI string in src/ to docs/translation-review.csv for native-speaker review.
 *   npx tsx scripts/i18n-review.ts
 * Sources, found by parsing (no regexes over code):
 *  - tx("english", "amharic") calls. Oromo comes from src/lib/om.ts, looked up by the English.
 *  - object literals with en + am keys (i18n D, Calculator COPY, CATEGORY_LABELS, report LBL, guides…).
 *  - object literals with <field>_en + <field>_am keys (places names and services).
 *  - Record<Lang, string> constants such as Calculator HOW.
 * See docs/translation-review.md for the review procedure and where fixes go. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { OM } from "../src/lib/om";

const ROOT = join(import.meta.dirname, "..");
const OUT = join(ROOT, "docs/translation-review.csv");
const ETHIOPIC = /[ሀ-፿]/;

interface Row { id: string; where: string[]; en: string; am: string; om: string | undefined }
const rows = new Map<string, Row>();

const files: string[] = [];
const walk = (d: string) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(p) && !p.endsWith("lib/om.ts")) files.push(p); });
walk(join(ROOT, "src"));

for (const file of files) {
  const rel = relative(ROOT, file);
  const src = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const consts = new Map<string, ts.Expression>();
  src.forEachChild(function collect(n) {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) consts.set(n.name.text, n.initializer);
    n.forEachChild(collect);
  });
  const str = (e: ts.Expression | undefined, depth = 0): string | undefined => {
    if (!e) return undefined;
    if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
    if (ts.isIdentifier(e) && depth < 3) return str(consts.get(e.text), depth + 1);
    return undefined;
  };
  const line = (n: ts.Node) => `${rel}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
  const keyOf = (p: ts.ObjectLiteralElementLike) => (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : undefined);
  // Dotted path to an object literal, e.g. D.brand, GUIDES.home.steps[0], PLACES[ewla]
  const path = (n: ts.Node): string => {
    const parts: string[] = [];
    for (let c: ts.Node = n; c.parent; c = c.parent) {
      const p = c.parent;
      if (ts.isPropertyAssignment(p)) parts.unshift("." + (keyOf(p) ?? "?"));
      else if (ts.isArrayLiteralExpression(p)) {
        const idProp = ts.isObjectLiteralExpression(c) ? c.properties.find((q) => keyOf(q) === "id" && ts.isPropertyAssignment(q)) : undefined;
        const idv = idProp && ts.isPropertyAssignment(idProp) ? str(idProp.initializer) : undefined;
        parts.unshift(`[${idv ?? p.elements.indexOf(c as ts.Expression)}]`);
      } else if (ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) { parts.unshift(p.name.text); break; }
      else if (ts.isCallExpression(p) || ts.isFunctionLike(p)) { parts.unshift("…"); break; }
    }
    return parts.join("").replace(/^\./, "");
  };
  const add = (id: string, where: string, en: string, am: string, om: string | undefined) => {
    if (!ETHIOPIC.test(am) && am !== en) return; // language-keyed maps like { am: "am", en: "en" }, not copy
    const r = rows.get(id);
    if (r) { if (!r.where.includes(where)) r.where.push(where); } else rows.set(id, { id, where: [where], en, am, om: om || undefined });
  };

  src.forEachChild(function visit(n) {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "tx") {
      const [en, am] = [str(n.arguments[0]), str(n.arguments[1])];
      // One row per English+Amharic pair: the same English can carry different Amharic per screen.
      if (en !== undefined && am !== undefined) add(`tx-${createHash("sha1").update(en + "\0" + am).digest("hex").slice(0, 8)}`, line(n), en, am, OM[en]);
    }
    if (ts.isObjectLiteralExpression(n)) {
      const props = new Map<string, ts.Expression>();
      for (const p of n.properties) { const k = keyOf(p); if (k && ts.isPropertyAssignment(p)) props.set(k, p.initializer); }
      const en = str(props.get("en")), am = str(props.get("am"));
      if (en !== undefined && am !== undefined) add(`${rel.split("/").pop()}:${path(n)}`, line(n), en, am, str(props.get("om")));
      for (const k of props.keys()) {
        const f = k.match(/^(.+)_en$/)?.[1];
        const fen = f && str(props.get(`${f}_en`)), fam = f && str(props.get(`${f}_am`));
        if (f && fen !== undefined && fam !== undefined) add(`${rel.split("/").pop()}:${path(n)}.${f}`, line(n), fen, fam, str(props.get(`${f}_om`)));
      }
    }
    n.forEachChild(visit);
  });
}

const cell = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const head = ["id", "file:line", "english", "amharic", "oromo", "oromo_status", "reviewer_am_ok", "reviewer_am_fix", "reviewer_om_ok", "reviewer_om_fix", "notes"];
const list = [...rows.values()].sort((a, b) => a.where[0].localeCompare(b.where[0], undefined, { numeric: true }));
const body = list.map((r) => [r.id, r.where.join("; "), r.en, r.am, r.om ?? "", r.om ? "ok" : "missing", "", "", "", "", ""].map(cell).join(","));
// BOM + CRLF so Excel opens it as UTF-8 and shows Ethiopic script.
writeFileSync(OUT, "﻿" + [head.join(","), ...body].join("\r\n") + "\r\n");

const missing = list.filter((r) => !r.om);
const bySource = new Map<string, [number, number]>();
for (const r of list) { const f = r.where[0].split(":")[0]; const [t, m] = bySource.get(f) ?? [0, 0]; bySource.set(f, [t + 1, m + (r.om ? 0 : 1)]); }
console.log(`Wrote ${relative(ROOT, OUT)}: ${list.length} strings, ${missing.length} without Afaan Oromo (shown in English).`);
for (const [f, [t, m]] of [...bySource].sort((a, b) => b[1][0] - a[1][0])) console.log(`  ${String(t).padStart(4)} strings, ${String(m).padStart(3)} missing  ${f}`);
