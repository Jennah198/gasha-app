"use client";
// The disguise. Looks and behaves like a stock phone calculator.
//  - First visit on a device: the calculator asks the person to create a passcode on its own
//    keypad (6–16 keys, digits plus two operator keys side by side, no easy patterns). Typed twice to confirm.
//  - After that: a fully working calculator. Typing the passcode and pressing "=" opens the app.
//    A wrong passcode just calculates, so nothing reveals that there is anything behind it.
import { useCallback, useEffect, useRef, useState } from "react";
import { inLang, LANGS, type Lang } from "@/lib/i18n";
import { checkPin, hasPin, PIN_MAX, pinProblem, pinStrength, prefLang, setPin } from "@/lib/lock";

type Op = "+" | "−" | "×" | "÷" | null;
const KEYS: { k: string; kind: "fn" | "op" | "num"; wide?: boolean }[] = [
  { k: "AC", kind: "fn" }, { k: "±", kind: "fn" }, { k: "%", kind: "fn" }, { k: "÷", kind: "op" },
  { k: "7", kind: "num" }, { k: "8", kind: "num" }, { k: "9", kind: "num" }, { k: "×", kind: "op" },
  { k: "4", kind: "num" }, { k: "5", kind: "num" }, { k: "6", kind: "num" }, { k: "−", kind: "op" },
  { k: "1", kind: "num" }, { k: "2", kind: "num" }, { k: "3", kind: "num" }, { k: "+", kind: "op" },
  { k: "0", kind: "num", wide: true }, { k: ".", kind: "num" }, { k: "=", kind: "op" },
];

// Setup copy is shown before the person has picked a language, in all three.
const COPY: Record<string, { en: string } & Partial<Record<Lang, string>>> = {
  create: { am: "የይለፍ ኮድ ይፍጠሩ", om: "Koodii iccitii uumi", en: "Create your passcode", ti: "ናይ ምሕላፍ ኮድ ፍጠሩ", so: "Samee koodkaaga sirta ah" },
  confirm: { am: "ለማረጋገጥ ኮዱን እንደገና ይጻፉ፣ ከዚያ =", om: "Mirkaneessuuf koodii irra deebi'ii barreessi, achi =", en: "Type it again to confirm, then =" },
  mismatch: { am: "አልተመሳሰሉም። እንደገና ይጀምሩ።", om: "Wal hin simne. Irra deebi'ii jalqabi.", en: "They didn't match. Start again." },
  short: { am: "ቢያንስ 6 ቁልፎች ያስፈልጋሉ።", om: "Yoo xiqqaate furtuu 6 barbaachisa.", en: "Use at least 6 keys." },
  long: { am: "ከ16 ቁልፎች አይበልጥ።", om: "Furtuu 16 hin caalin.", en: "Use at most 16 keys." },
  digit: { am: "ቢያንስ አንድ ቁጥር ይጨምሩ።", om: "Yoo xiqqaate lakkoofsa tokko dabali.", en: "Add at least one number." },
  symbol: { am: "ቢያንስ አንድ ምልክት ይጨምሩ (+ − × ÷ . %)።", om: "Yoo xiqqaate mallattoo tokko dabali (+ − × ÷ . %).", en: "Add at least one symbol (+ − × ÷ . %)." },
  seq: { am: "ሁለት ምልክቶችን ጎን ለጎን ያስቀምጡ፣ ለምሳሌ −− ወይም +×።", om: "Mallattoo lama walitti aansii kaa'i, fakkeenyaaf −− ykn +×.", en: "Put two symbols side by side, like −− or +×." },
  weak: { am: "በቀላሉ ሊገመት ይችላል። ምሳሌውን፣ ድግግሞሽንና እንደ 123456 ያሉ ተከታታይ ቁጥሮችን ያስወግዱ።", om: "Salphaatti tilmaamama. Fakkeenya, irra deebii fi tartiiba akka 123456 hin fayyadamin.", en: "Too easy to guess. Avoid the example, repeats and runs like 123456." },
  recover: { am: "ኮዱን ከረሱ ልንመልሰው አንችልም። የተሳሳተ ኮድ ዝም ብሎ ያሰላል።", om: "Koodii yoo irraanfatte deebisuu hin dandeenyu. Koodiin dogoggoraa herrega qofa hojjeta.", en: "We can't recover a forgotten code. A wrong code just calculates." },
  show: { am: "አሳይ", om: "Agarsiisi", en: "Show" },
  hide: { am: "ደብቅ", om: "Dhoksi", en: "Hide" },
};
const STRENGTH = {
  weak: { am: "ጥንካሬ፦ ደካማ", om: "Cimina: laafaa", en: "Strength: weak", color: "bg-[#ff453a]" },
  ok: { am: "ጥንካሬ፦ መካከለኛ", om: "Cimina: giddu-galeessa", en: "Strength: okay", color: "bg-[#ff9f0a]" },
  strong: { am: "ጥንካሬ፦ ጠንካራ", om: "Cimina: cimaa", en: "Strength: strong", color: "bg-[#30d158]" },
};

// First-run steps, in the language picked on the switch. The current step is highlighted.
const STEPS: ({ en: string } & Partial<Record<Lang, string>>)[] = [
  { am: "6–16 ቁልፎችን ይጻፉ። ሁለት ምልክቶችን ጎን ለጎን ያካትቱ።", om: "Furtuu 6–16 barreessi. Mallattoo lama walitti aansee galchi.", en: "Type 6–16 keys. Include two symbols side by side.",
    ti: "6–16 መፋትሕ ጽሓፉ። ክልተ ምልክታት ጎን ንጎን ኣእትዉ።", so: "Qor 6–16 fure. Ku dar laba calaamadood oo is ag yaal.", aa: "6–16 furtu uktub. Nammay astooti itta-garil culus." },
  { am: "= ይጫኑ፣ እንደገና ይጻፉት፣ ደግመው = ይጫኑ።", om: "= tuqi, irra deebi'ii barreessi, ammas = tuqi.", en: "Press =, type it again, then press = again.",
    ti: "= ጠውቑ፣ ደጊምኩም ጽሓፉዎ፣ ከምብሓድሽ = ጠውቑ።", so: "Riix =, mar kale qor, kadib riix = mar kale.", aa: "= qabis, qagis uktub, tokkel = qabis." },
  { am: "በሚቀጥለው ጊዜ፦ ኮድዎን ጽፈው = ሲጫኑ ይከፈታል።", om: "Yeroo itti aanu: koodii kee barreessiitii = tuqi, ni banama.", en: "Next time: type your passcode and press = to open.",
    ti: "ኣብ ዝቕጽል ግዜ፦ ኮድኩም ጽሒፍኩም = ምስ ጠወቕኩም ይኽፈት።", so: "Marka xigta: qor koodkaaga oo riix = si uu u furmo.", aa: "Tama gedda: kood uktub, = qabtek fakkimta." },
];
// Shown as keycaps. pinProblem rejects it, so nobody can copy it as their passcode.
const EXAMPLE = ["5", "8", "−", "−", "3", "0", "2", "+", "1", "7"];

function fmt(n: number) {
  if (!isFinite(n)) return "Error";
  const s = Math.abs(n) >= 1e9 || (Math.abs(n) < 1e-6 && n !== 0) ? n.toExponential(4) : String(+n.toPrecision(9));
  const [i, d] = s.split(".");
  return /e/.test(s) ? s : Number(i).toLocaleString("en-US") + (d ? "." + d : "");
}

type Mode = "loading" | "setup" | "confirm" | "login";

export default function Calculator({ onUnlock }: { onUnlock: (lang: Lang) => void }) {
  const [mode, setMode] = useState<Mode>("loading");
  const [lang, setLang] = useState<Lang>("am");
  // setup state
  const [entry, setEntry] = useState("");
  const [first, setFirst] = useState("");
  const [visible, setVisible] = useState(true);
  const [note, setNote] = useState<keyof typeof COPY | null>(null);
  // calculator state
  const [display, setDisplay] = useState("0");
  const [expr, setExpr] = useState("");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [fresh, setFresh] = useState(true);
  const seq = useRef("");

  useEffect(() => {
    // localStorage is only readable in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(hasPin() ? "login" : "setup");
    const l = prefLang();
    if (l) setLang(l);
  }, []);

  const setupPress = useCallback(async (k: string) => {
    setNote(null);
    if (k === "AC") return setEntry("");
    if (k === "±") return setEntry((e) => [...e].slice(0, -1).join("")); // acts as backspace while creating
    if (k !== "=") return setEntry((e) => ([...e].length < PIN_MAX ? e + k : e));
    if (mode === "setup") {
      const p = pinProblem(entry);
      if (p) return setNote(p);
      setFirst(entry); setEntry(""); setMode("confirm");
      return;
    }
    if (entry !== first) { setNote("mismatch"); setFirst(""); setEntry(""); setMode("setup"); return; }
    await setPin(entry, lang);
    onUnlock(lang);
  }, [mode, entry, first, lang, onUnlock]);

  const calcPress = useCallback((k: string) => {
    if (k === "=") {
      // Checked in the background so the sum shows at once: a pause after "=" would give the disguise away.
      void checkPin(seq.current).then((ok) => { if (ok) onUnlock(prefLang() ?? lang); });
      seq.current = "";
    } else if (k === "AC") seq.current = "";
    else seq.current = (seq.current + k).slice(-24);

    const cur = parseFloat(display.replace(/,/g, ""));
    const apply = (a: number, b: number, o: Op) => (o === "+" ? a + b : o === "−" ? a - b : o === "×" ? a * b : o === "÷" ? a / b : b);
    if (/^\d$/.test(k)) { setDisplay(fresh || display === "0" ? k : display.length < 11 ? display + k : display); setFresh(false); setExpr((x) => x + k); }
    else if (k === ".") { if (fresh) { setDisplay("0."); setFresh(false); } else if (!display.includes(".")) setDisplay(display + "."); setExpr((x) => x + "."); }
    else if (k === "AC") { setDisplay("0"); setAcc(null); setOp(null); setFresh(true); setExpr(""); }
    else if (k === "±") { setDisplay(fmt(-cur)); }
    else if (k === "%") { setDisplay(fmt(cur / 100)); setExpr((x) => x + "%"); }
    else if (k === "=") { if (op && acc != null) { const r = apply(acc, cur, op); setExpr((x) => x + " ="); setDisplay(fmt(r)); setAcc(null); setOp(null); setFresh(true); } }
    else { const r = op && acc != null && !fresh ? apply(acc, cur, op) : cur; setAcc(r); setDisplay(fmt(r)); setOp(k as Op); setFresh(true); setExpr((x) => (x.endsWith("=") ? fmt(r) : x) + ` ${k} `); }
  }, [display, acc, op, fresh, onUnlock, lang]);

  const press = useCallback((k: string) => { void (mode === "login" ? calcPress(k) : mode === "loading" ? undefined : setupPress(k)); }, [mode, calcPress, setupPress]);

  useEffect(() => {
    const map: Record<string, string> = { "/": "÷", "*": "×", "-": "−", "+": "+", Enter: "=", "=": "=", Escape: "AC", Delete: "AC", "%": "%", ".": "." };
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = /^\d$/.test(e.key) ? e.key : e.key === "Backspace" && mode !== "login" ? "±" : map[e.key];
      if (k) { e.preventDefault(); press(k); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [press, mode]);

  const setup = mode === "setup" || mode === "confirm";
  const shown = setup ? (entry ? (visible ? entry : "•".repeat([...entry].length)) : "") : display;
  const size = shown.length > 12 ? "text-4xl" : shown.length > 9 ? "text-5xl" : shown.length > 7 ? "text-6xl" : "text-7xl";

  return (
    <main className="min-h-dvh bg-black text-white flex items-end sm:items-center justify-center select-none" style={{ fontFamily: "-apple-system, 'SF Pro Display', 'Helvetica Neue', Roboto, var(--font-noto-ethiopic), sans-serif" }}>
      <div className="w-full max-w-sm px-4 pb-8 sm:pb-6 sm:rounded-[44px] sm:bg-black sm:shadow-[0_0_0_10px_#1c1c1e] sm:py-8">
        {setup && (
          <div className="mb-3 rounded-3xl bg-[#1c1c1e] p-4" aria-live="polite">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-semibold text-[17px]">{mode === "setup" ? inLang(COPY.create, lang) : inLang(COPY.confirm, lang)}</h1>
              <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="Language" className="shrink-0 rounded-full bg-black/60 text-white text-[12px] font-semibold px-2.5 h-7 outline-none">
                {LANGS.map((l) => <option key={l.id} value={l.id} className="text-black">{l.name}</option>)}
              </select>
            </div>
            <ol lang={lang} className="mt-3 space-y-2 text-[14px] leading-snug">
              {STEPS.map((st, i) => {
                const now = (mode === "setup" && i === 0) || (mode === "confirm" && i === 1);
                return (
                  <li key={i} className={`flex gap-2.5 ${now ? "text-white" : "text-white/45"}`}>
                    <span aria-hidden="true" className={`grid place-items-center size-5 shrink-0 rounded-full text-[11px] font-semibold tabular-nums ${now ? "bg-[#ff9f0a] text-white" : "bg-[#333333] text-white/60"}`}>{i + 1}</span>
                    <span>{inLang(st, lang)}</span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-3 flex items-center gap-1" role="img" aria-label={`Example: ${EXAMPLE.join(" ")}`}>
              {EXAMPLE.map((k, i) => {
                const pair = i === 2 || i === 3;
                return <span key={i} aria-hidden="true" className={`grid place-items-center size-6 rounded-full text-[13px] ${pair ? "bg-[#ff9f0a] text-white" : "bg-[#333333] text-white/80"}`}>{k}</span>;
              })}
            </div>
            <p className="mt-3 text-white/45 text-[12px]">{inLang(COPY.recover, lang)}</p>
            {mode === "setup" && entry && !note && (() => {
              const st = STRENGTH[pinStrength(entry)];
              return <p className="mt-2 flex items-center gap-1.5 text-[12px] text-white/70"><span aria-hidden="true" className={`size-2 rounded-full ${st.color}`} />{inLang(st, lang)}</p>;
            })()}
            {note && <p role="alert" className="mt-2 font-semibold text-[13px] text-[#FFC5D3]">{inLang(COPY[note], lang)}</p>}
          </div>
        )}
        <div className="flex items-center justify-end gap-2 px-3 min-h-6 text-white/45 text-xl tabular-nums truncate">
          {setup ? (
            <button onClick={() => setVisible(!visible)} className="text-[13px] flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-white/80" aria-pressed={visible}>
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">{visible ? <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4M6.6 6.6A17 17 0 002 12s3.5 7 10 7a9.7 9.7 0 005.4-1.6" /> : <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z" />}</svg>
              {visible ? inLang(COPY.hide, lang) : inLang(COPY.show, lang)}
            </button>
          ) : expr}
        </div>
        <div className={`${size} font-light text-right px-3 pb-4 tabular-nums truncate min-h-[96px]`} aria-live="polite" aria-label="Display">
          {shown}
        </div>
        <div className="grid grid-cols-4 gap-3">
          {KEYS.map(({ k, kind, wide }) => {
            const active = !setup && kind === "op" && k !== "=" && op === k && fresh;
            const base = kind === "fn" ? "bg-[#a5a5a5] text-black" : kind === "op" ? (active ? "bg-white text-[#ff9f0a]" : "bg-[#ff9f0a] text-white") : "bg-[#333333] text-white";
            const label = setup && k === "±" ? "⌫" : k === "AC" && ((setup && entry) || (!setup && display !== "0")) ? "C" : k;
            return (
              <button
                key={k}
                onClick={() => press(k)}
                className={`${base} ${wide ? "col-span-2 justify-start pl-8" : "justify-center"} flex items-center h-[78px] rounded-full text-[32px] font-normal active:brightness-125 transition`}
                aria-label={k === "AC" ? "All clear" : setup && k === "±" ? "Backspace" : k}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
