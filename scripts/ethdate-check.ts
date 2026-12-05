// Sanity checks for the Ethiopian calendar converter against known dates.
import { ethToIso, fmtEth, toEth } from "../src/lib/ethdate";
const cases: [string, string][] = [
  ["2026-09-11", "2019-1-1"], // Enkutatash 2019 E.C.
  ["2027-09-11", "2019-13-6"], // Pagume 6: 2019 E.C. is a leap year
  ["2027-09-12", "2020-1-1"],
  ["2023-09-12", "2016-1-1"], // after Pagume 6 (2015 E.C. was a leap year)
  ["2024-01-07", "2016-4-28"], // Genna (Ethiopian Christmas)
  ["2025-01-19", "2017-5-11"], // Timket
  ["2026-12-05", "2019-3-26"],
  ["2027-09-10", "2019-13-5"],
];
let bad = 0;
for (const [g, e] of cases) {
  const r = toEth(g)!;
  const got = `${r.year}-${r.month}-${r.day}`;
  const back = ethToIso(r);
  const ok = got === e && back === g;
  if (!ok) bad++;
  console.log(ok ? "ok  " : "FAIL", g, "->", got, "expected", e, "| back", back, "|", fmtEth(g, "am"), "|", fmtEth(g, "om"));
}
process.exit(bad ? 1 : 0);
