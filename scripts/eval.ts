/**
 * Evaluates the analysis pipeline on the labelled synthetic corpus (data/samples/labels.json)
 * and validates every output object against the JSON Schemas in /schemas.
 *
 *   npx tsx scripts/eval.ts            # on-device rules engine
 *   npx tsx scripts/eval.ts --ai       # LLM engine (needs `npm run dev` + ANTHROPIC_API_KEY)
 *
 * Scoring (message level, per category):
 *  - expected category predicted                  -> true positive
 *  - expected category missed (not ambiguous)     -> false negative  (ambiguous misses are not penalised)
 *  - predicted category not expected, confidence medium/high -> false positive (low-confidence = "needs context", not counted)
 *  - trap message flagged with medium/high        -> trap failure (reported separately)
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parseExport } from "../src/lib/parsers";
import { analyzeConversation } from "../src/lib/analysis/pipeline";
import { CATEGORIES } from "../src/lib/types";

const root = process.cwd();
const useAI = process.argv.includes("--ai");
const base = process.env.GASHA_URL || "http://localhost:3000";

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateConv = ajv.compile(JSON.parse(readFileSync(join(root, "schemas/normalized-conversation.schema.json"), "utf8")));
const validateFinding = ajv.compile(JSON.parse(readFileSync(join(root, "schemas/finding.schema.json"), "utf8")));

interface LabelFile {
  scenarios: {
    file: string; self: string; expected_patterns: string[];
    messages: { message_id: string; expected_categories: string[]; ambiguous: boolean; trap: string | null; text: string }[];
  }[];
}
const labels: LabelFile = JSON.parse(readFileSync(join(root, "data/samples/labels.json"), "utf8"));

const tally = Object.fromEntries(CATEGORIES.map((c) => [c, { tp: 0, fp: 0, fn: 0 }]));
let trapFailures = 0, traps = 0, schemaErrors = 0;
const patternRows: string[] = [];

(async () => {
  for (const s of labels.scenarios) {
    const conv = parseExport(readFileSync(join(root, "data/samples", s.file), "utf8"), s.file);
    conv.participants.forEach((p) => (p.is_self = p.display_alias === s.self));
    if (!validateConv(conv)) { schemaErrors++; console.error("conversation schema:", s.file, validateConv.errors?.slice(0, 3)); }

    const r = await analyzeConversation(conv, useAI ? "ai" : "on_device", base);
    for (const f of r.findings) if (!validateFinding(f)) { schemaErrors++; console.error("finding schema:", (f as { title: string }).title, validateFinding.errors?.slice(0, 3)); }
    if (useAI && r.engineUsed !== "llm") console.warn(`  ! ${s.file}: AI unavailable, fell back to rules (${r.fallbackReason})`);

    const pred = new Map(r.labels.map((l) => [l.message_id, l]));
    for (const m of s.messages) {
      const l = pred.get(m.message_id);
      const confident = !!l && l.confidence_band !== "low" && l.context_flag === "none";
      const got = new Set(l?.categories ?? []);
      for (const c of CATEGORIES) {
        const exp = m.expected_categories.includes(c);
        if (exp && got.has(c)) tally[c].tp++;
        else if (exp && !got.has(c) && !m.ambiguous) tally[c].fn++;
        else if (!exp && got.has(c) && confident && !m.ambiguous) tally[c].fp++;
      }
      if (m.trap) {
        traps++;
        if (confident && got.size) { trapFailures++; console.log(`  trap flagged: ${s.file} ${m.message_id} "${m.text.slice(0, 50)}" -> ${[...got]}`); }
      }
    }
    const found = new Set(r.findings.filter((f) => f.kind === "temporal_pattern").map((f) => f.pattern!.rule_id));
    if (r.findings.some((f) => f.pattern?.rule_id === "repeated_category")) found.add("repeated_category");
    const exp = new Set(s.expected_patterns.map((p) => (p === "night_burst" ? "burst_unanswered" : p)));
    patternRows.push(`${s.file.padEnd(36)} expected [${[...exp].join(", ")}]  found [${[...found].filter(Boolean).join(", ")}]  findings=${r.findings.length} engine=${r.engineUsed}${r.model ? "/" + r.model : ""}`);
  }

  console.log(`\nEngine: ${useAI ? "AI (LLM structured output)" : "on-device rules"}\n`);
  console.log("category".padEnd(30), "prec  recall  tp fp fn");
  let TP = 0, FP = 0, FN = 0;
  for (const c of CATEGORIES) {
    const { tp, fp, fn } = tally[c];
    TP += tp; FP += fp; FN += fn;
    const p = tp + fp ? tp / (tp + fp) : 1, rc = tp + fn ? tp / (tp + fn) : 1;
    console.log(c.padEnd(30), p.toFixed(2), " ", rc.toFixed(2), "  ", tp, fp, fn);
  }
  console.log("MICRO".padEnd(30), (TP / (TP + FP || 1)).toFixed(2), " ", (TP / (TP + FN || 1)).toFixed(2), "  ", TP, FP, FN);
  console.log(`\nTraps flagged with confidence: ${trapFailures}/${traps}`);
  console.log(`Schema violations: ${schemaErrors}\n`);
  patternRows.forEach((r) => console.log(r));
  console.log("\nNote: the rules lexicon was written alongside this corpus, so its score is a smoke test, not a generalisation claim.");
})();
