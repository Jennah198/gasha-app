"use client";
// The disguise. Looks and behaves like a stock phone calculator.
// Unlock mode (NEXT_PUBLIC_UNLOCK_CODE):
//   unset    -> pressing ANY key opens the app (hackathon demo default)
//   "1234"   -> works as a real calculator; typing 1234 then "=" opens the app
import { useCallback, useEffect, useRef, useState } from "react";

const CODE = process.env.NEXT_PUBLIC_UNLOCK_CODE || "";

type Op = "+" | "−" | "×" | "÷" | null;
const KEYS: { k: string; kind: "fn" | "op" | "num"; wide?: boolean }[] = [
  { k: "AC", kind: "fn" }, { k: "±", kind: "fn" }, { k: "%", kind: "fn" }, { k: "÷", kind: "op" },
  { k: "7", kind: "num" }, { k: "8", kind: "num" }, { k: "9", kind: "num" }, { k: "×", kind: "op" },
  { k: "4", kind: "num" }, { k: "5", kind: "num" }, { k: "6", kind: "num" }, { k: "−", kind: "op" },
  { k: "1", kind: "num" }, { k: "2", kind: "num" }, { k: "3", kind: "num" }, { k: "+", kind: "op" },
  { k: "0", kind: "num", wide: true }, { k: ".", kind: "num" }, { k: "=", kind: "op" },
];

function fmt(n: number) {
  if (!isFinite(n)) return "Error";
  const s = Math.abs(n) >= 1e9 || (Math.abs(n) < 1e-6 && n !== 0) ? n.toExponential(4) : String(+n.toPrecision(9));
  const [i, d] = s.split(".");
  return /e/.test(s) ? s : Number(i).toLocaleString("en-US") + (d ? "." + d : "");
}

export default function Calculator({ onUnlock }: { onUnlock: () => void }) {
  const [display, setDisplay] = useState("0");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [fresh, setFresh] = useState(true);
  const typed = useRef("");

  const press = useCallback(
    (k: string) => {
      if (!CODE) { onUnlock(); return; }
      // Secret-code mode: a fully working calculator.
      if (k === "=" && typed.current.endsWith(CODE)) { typed.current = ""; onUnlock(); return; }
      typed.current = /\d/.test(k) ? (typed.current + k).slice(-12) : "";
      const cur = parseFloat(display.replace(/,/g, ""));
      const apply = (a: number, b: number, o: Op) => (o === "+" ? a + b : o === "−" ? a - b : o === "×" ? a * b : o === "÷" ? a / b : b);
      if (/^\d$/.test(k)) { setDisplay(fresh || display === "0" ? k : display.length < 11 ? display + k : display); setFresh(false); }
      else if (k === ".") { if (fresh) { setDisplay("0."); setFresh(false); } else if (!display.includes(".")) setDisplay(display + "."); }
      else if (k === "AC") { setDisplay("0"); setAcc(null); setOp(null); setFresh(true); }
      else if (k === "±") setDisplay(fmt(-cur));
      else if (k === "%") setDisplay(fmt(cur / 100));
      else if (k === "=") { if (op && acc != null) { setDisplay(fmt(apply(acc, cur, op))); setAcc(null); setOp(null); setFresh(true); } }
      else { const r = op && acc != null && !fresh ? apply(acc, cur, op) : cur; setAcc(r); setDisplay(fmt(r)); setOp(k as Op); setFresh(true); }
    },
    [display, acc, op, fresh, onUnlock],
  );

  useEffect(() => {
    const map: Record<string, string> = { "/": "÷", "*": "×", "-": "−", "+": "+", Enter: "=", "=": "=", Escape: "AC", Backspace: "AC", "%": "%", ".": "." };
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = /^\d$/.test(e.key) ? e.key : map[e.key];
      if (k) { e.preventDefault(); press(k); } else if (!CODE && e.key.length === 1) press(e.key);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [press]);

  const size = display.length > 9 ? "text-5xl" : display.length > 7 ? "text-6xl" : "text-7xl";
  return (
    <main className="min-h-dvh bg-black text-white flex items-end sm:items-center justify-center select-none" style={{ fontFamily: "-apple-system, 'SF Pro Display', 'Helvetica Neue', Roboto, sans-serif" }}>
      <div className="w-full max-w-sm px-4 pb-8 sm:pb-6 sm:rounded-[44px] sm:bg-black sm:shadow-[0_0_0_10px_#1c1c1e] sm:py-8">
        <div className={`${size} font-light text-right px-3 pb-4 tabular-nums truncate`} aria-live="polite" aria-label="Display">
          {display}
        </div>
        <div className="grid grid-cols-4 gap-3">
          {KEYS.map(({ k, kind, wide }) => {
            const active = kind === "op" && k !== "=" && op === k && fresh;
            const base = kind === "fn" ? "bg-[#a5a5a5] text-black" : kind === "op" ? (active ? "bg-white text-[#ff9f0a]" : "bg-[#ff9f0a] text-white") : "bg-[#333333] text-white";
            return (
              <button
                key={k}
                onClick={() => press(k)}
                className={`${base} ${wide ? "col-span-2 justify-start pl-8" : "justify-center"} flex items-center h-[78px] rounded-full text-[32px] font-normal active:brightness-125 transition`}
                aria-label={k === "AC" ? "All clear" : k}
              >
                {k === "AC" && display !== "0" ? "C" : k}
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
