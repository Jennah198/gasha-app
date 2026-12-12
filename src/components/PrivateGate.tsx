"use client";
// Gate for the private section (Analysis, Vault, Chat, Community).
//  1. First time: sign in or create an account (phone number or email + password).
//  2. Then choose a second lock for this device: PIN, pattern or password. No fingerprint.
//  3. Next visits: only the second lock, unless the session has ended on the server.
import { useEffect, useRef, useState } from "react";
import { useTx } from "@/lib/i18n";
import { authenticate, getToken, sessionValid, setConsent, type AuthError } from "@/lib/account";
import { checkLock, lockKind, lockProblem, setLock, waitMs, type LockKind } from "@/lib/applock";
import { Icon, SecretInput } from "./ui";

type Stage = "loading" | "auth" | "consent" | "setup" | "unlock";

export default function PrivateGate({ onUnlock }: { onUnlock: (secret: string) => void }) {
  const [stage, setStage] = useState<Stage>("loading");

  useEffect(() => {
    // localStorage is only readable after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStage(!getToken() ? "auth" : lockKind() ? "unlock" : "setup");
  }, []);

  return (
    <section className="mx-auto max-w-sm px-4 py-12 md:py-16">
      <div className="grid place-items-center size-12 rounded-2xl bg-raised text-ink/70 mx-auto"><Icon name="lock" className="size-6" /></div>
      {stage === "auth" && <Auth onDone={(askConsent) => setStage(askConsent ? "consent" : "setup")} />}
      {stage === "consent" && <Consent onDone={() => setStage("setup")} />}
      {stage === "setup" && <Setup onDone={onUnlock} />}
      {stage === "unlock" && <Unlock onDone={onUnlock} onForgot={() => setStage("auth")} onExpired={() => setStage("auth")} />}
    </section>
  );
}

function Auth({ onDone }: { onDone: (askConsent: boolean) => void }) {
  const tx = useTx();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<AuthError | null>(null);
  const msg: Record<AuthError, string> = {
    bad_id: tx("Enter a phone number or email.", "ስልክ ቁጥር ወይም ኢሜይል ያስገቡ።"),
    bad_password: tx("Use at least 8 characters.", "ቢያንስ 8 ፊደላት ይጠቀሙ።"),
    exists: tx("This account already exists. Sign in instead.", "ይህ አካውንት አስቀድሞ አለ። ይግቡ።"),
    wrong: tx("Wrong phone, email or password.", "ስልክ፣ ኢሜይል ወይም የይለፍ ቃል ተሳስቷል።"),
    rate_limited: tx("Too many tries. Wait a few minutes.", "ብዙ ሙከራዎች። ጥቂት ደቂቃዎች ይጠብቁ።"),
    offline: tx("You're offline. Connect to sign in.", "ከመስመር ውጭ ነዎት። ለመግባት ይገናኙ።"),
    failed: tx("Something went wrong. Try again.", "ችግር ተፈጥሯል። እንደገና ይሞክሩ።"),
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await authenticate(mode, id, pw);
    setBusy(false);
    if ("error" in r) return setErr(r.error);
    setPw("");
    onDone(r.me.consent === null);
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <h1 className="text-center text-2xl font-semibold">{mode === "login" ? tx("Sign in", "ይግቡ") : tx("Create account", "አካውንት ይፍጠሩ")}</h1>
      <label className="mt-6 block text-sm font-medium" htmlFor="acct-id">{tx("Phone or email", "ስልክ ወይም ኢሜይል")}</label>
      <input id="acct-id" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" inputMode="email" spellCheck={false} autoCapitalize="off"
        className="mt-1.5 w-full rounded-xl border border-line px-3 h-12 bg-white" placeholder="09… / name@mail.com" />
      <label className="mt-4 block text-sm font-medium">{tx("Password", "የይለፍ ቃል")}</label>
      <SecretInput className="mt-1.5" value={pw} onChange={setPw} autoComplete={mode === "login" ? "current-password" : "new-password"} />
      {err && <p role="alert" className="mt-3 text-sm text-rose">{msg[err]}</p>}
      <button className="btn btn-dark w-full mt-6" disabled={busy || !id || !pw}>{mode === "login" ? tx("Sign in", "ይግቡ") : tx("Create account", "አካውንት ይፍጠሩ")}</button>
      <button type="button" className="mt-3 w-full h-11 text-sm font-medium text-ink/60 hover:text-ink" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(null); }}>
        {mode === "login" ? tx("New here? Create an account", "አዲስ ነዎት? አካውንት ይፍጠሩ") : tx("Have an account? Sign in", "አካውንት አለዎት? ይግቡ")}
      </button>
    </form>
  );
}

function KindPicker({ kind, onPick }: { kind: LockKind; onPick: (k: LockKind) => void }) {
  const tx = useTx();
  const opts: { k: LockKind; icon: string; label: string }[] = [
    { k: "pin", icon: "hash", label: tx("PIN", "ፒን") },
    { k: "pattern", icon: "grid", label: tx("Pattern", "ስርዓተ-ጥለት") },
    { k: "password", icon: "key", label: tx("Password", "የይለፍ ቃል") },
  ];
  return (
    <div className="mt-6 grid grid-cols-3 gap-1 rounded-xl border border-line p-1" role="radiogroup">
      {opts.map((o) => (
        <button key={o.k} type="button" role="radio" aria-checked={kind === o.k} onClick={() => onPick(o.k)}
          className={`h-14 rounded-lg flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${kind === o.k ? "bg-raised text-ink" : "text-ink/55 hover:text-ink"}`}>
          <Icon name={o.icon} className="size-[18px]" />{o.label}
        </button>
      ))}
    </div>
  );
}

/** One entry field for the chosen kind. Calls onSubmit with the secret. */
function SecretEntry({ kind, onSubmit, label }: { kind: LockKind; onSubmit: (s: string) => void; label: string }) {
  const [v, setV] = useState("");
  if (kind === "pattern") return <PatternPad key={label} onDone={onSubmit} />;
  return (
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (v) { onSubmit(v); setV(""); } }}>
      {kind === "pin" ? (
        <input type="password" inputMode="numeric" autoComplete="off" value={v} maxLength={12} aria-label={label} autoFocus
          onChange={(e) => setV(e.target.value.replace(/\D/g, ""))}
          className="w-full rounded-xl border border-line h-14 bg-white text-center text-2xl tracking-[0.4em] tabular-nums" />
      ) : (
        <SecretInput value={v} onChange={setV} autoComplete="off" />
      )}
      <button className="btn btn-dark w-full mt-4" disabled={!v}>{label}</button>
    </form>
  );
}

/** Asked once per account, after sign-in. Unticked by default; saying no changes nothing else. */
function Consent({ onDone }: { onDone: () => void }) {
  const tx = useTx();
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mt-6">
      <h1 className="text-center text-2xl font-semibold">{tx("Help improve the analysis?", "ትንተናውን ለማሻሻል ይረዳሉ?")}</h1>
      <p className="mt-4 text-[15px] leading-6 text-ink/70">{tx("With your permission, Gasha may use the messages you analyse, with names, phone numbers and other personal details removed, to train and improve its AI. You can change this any time in Privacy.", "በፈቃድዎ፣ ጋሻ የሚተነትኗቸውን መልዕክቶች ስሞች፣ ስልክ ቁጥሮችና ሌሎች የግል መረጃዎች ተወግደው AIውን ለማሰልጠንና ለማሻሻል ሊጠቀምባቸው ይችላል። ይህን በማንኛውም ጊዜ በግላዊነት ገጽ መቀየር ይችላሉ።")}</p>
      <label className="mt-5 flex items-start gap-3 rounded-xl border border-line p-4 cursor-pointer has-[:checked]:border-ink">
        <input type="checkbox" className="mt-0.5 size-5 accent-ink shrink-0" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span className="text-[15px] leading-6">{tx("I agree to let Gasha use my de-identified data to improve its AI", "ጋሻ ማንነቴ የማይታወቅበትን መረጃዬን AIውን ለማሻሻል እንዲጠቀም እስማማለሁ")}</span>
      </label>
      <p className="mt-3 text-sm text-ink/50">{tx("Saying no changes nothing about what you can use.", "አለመስማማት የሚጠቀሙበትን ምንም አይቀይርም።")}</p>
      <button className="btn btn-dark w-full mt-6" disabled={busy} onClick={async () => { setBusy(true); await setConsent(agree); onDone(); }}>{tx("Continue", "ቀጥል")}</button>
    </div>
  );
}

function Setup({ onDone }: { onDone: (secret: string) => void }) {
  const tx = useTx();
  const [kind, setKind] = useState<LockKind>("pin");
  const [first, setFirst] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const problems = {
    pin_short: tx("Use 6 to 12 digits.", "ከ6 እስከ 12 አሃዞች ይጠቀሙ።"),
    pin_weak: tx("Too easy to guess. Avoid repeats and runs like 123456.", "በቀላሉ ይገመታል። ድግግሞሽንና እንደ 123456 ያሉ ተከታታዮችን ያስወግዱ።"),
    pattern_short: tx("Connect at least 5 dots.", "ቢያንስ 5 ነጥቦችን ያገናኙ።"),
    password_short: tx("Use at least 8 characters.", "ቢያንስ 8 ፊደላት ይጠቀሙ።"),
  };

  async function submit(s: string) {
    if (first === null) {
      const p = lockProblem(kind, s);
      if (p) return setErr(problems[p]);
      setErr(null);
      return setFirst(s);
    }
    if (s !== first) { setFirst(null); return setErr(tx("They didn't match. Start again.", "አልተመሳሰሉም። እንደገና ይጀምሩ።")); }
    await setLock(kind, s);
    onDone(s);
  }

  return (
    <div className="mt-6">
      <h1 className="text-center text-2xl font-semibold">{first === null ? tx("Choose a lock", "መቆለፊያ ይምረጡ") : tx("Repeat to confirm", "ለማረጋገጥ ይድገሙ")}</h1>
      {first === null && <KindPicker kind={kind} onPick={(k) => { setKind(k); setErr(null); }} />}
      <SecretEntry kind={kind} onSubmit={submit} label={first === null ? tx("Next", "ቀጣይ") : tx("Confirm", "አረጋግጥ")} />
      {err && <p role="alert" className="mt-3 text-center text-sm text-rose">{err}</p>}
    </div>
  );
}

function Unlock({ onDone, onForgot, onExpired }: { onDone: (secret: string) => void; onForgot: () => void; onExpired: () => void }) {
  const tx = useTx();
  const kind = lockKind() ?? "pin";
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(s: string) {
    const wait = waitMs();
    if (wait > 0) return setErr(tx("Too many tries. Wait a moment.", "ብዙ ሙከራዎች። ትንሽ ይጠብቁ።"));
    setBusy(true);
    const ok = await checkLock(s);
    if (!ok) { setBusy(false); return setErr(tx("Wrong. Try again.", "ተሳስቷል። እንደገና ይሞክሩ።")); }
    // Offline counts as valid; only a session the server has ended asks for sign-in again.
    if (!(await sessionValid())) { setBusy(false); return onExpired(); }
    onDone(s);
  }

  return (
    <div className="mt-6">
      <h1 className="text-center text-2xl font-semibold">{tx("My space", "የግል ቦታዬ")}</h1>
      <div aria-busy={busy}><SecretEntry kind={kind} onSubmit={submit} label={tx("Unlock", "ክፈት")} /></div>
      {err && <p role="alert" className="mt-3 text-center text-sm text-rose">{err}</p>}
      <button type="button" className="mt-3 w-full h-11 text-sm font-medium text-ink/60 hover:text-ink" onClick={onForgot}>{tx("Forgot? Sign in again", "ረሱት? እንደገና ይግቡ")}</button>
    </div>
  );
}

/** 3×3 pattern lock. Drag across dots; lifting the finger submits. Result: dot indexes joined with "-". */
function PatternPad({ onDone }: { onDone: (s: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState<number[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [tip, setTip] = useState<[number, number] | null>(null);

  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 3, y = ((e.clientY - r.top) / r.height) * 3;
    setTip([x, y]);
    const cx = Math.floor(x), cy = Math.floor(y);
    // Only count a dot when the finger is near its centre, so diagonals don't clip neighbours.
    if (cx < 0 || cx > 2 || cy < 0 || cy > 2 || Math.hypot(x - cx - 0.5, y - cy - 0.5) > 0.35) return;
    const i = cy * 3 + cx;
    setPath((p) => (p.includes(i) ? p : [...p, i]));
  };
  const end = () => {
    if (!drawing) return;
    setDrawing(false); setTip(null);
    if (path.length) onDone(path.join("-"));
    setPath([]);
  };
  const c = (i: number) => [(i % 3) + 0.5, Math.floor(i / 3) + 0.5];

  return (
    <div ref={box} className="mt-6 mx-auto size-64 relative touch-none select-none"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrawing(true); at(e); }}
      onPointerMove={(e) => drawing && at(e)} onPointerUp={end} onPointerCancel={end} role="application" aria-label="Pattern">
      <svg viewBox="0 0 3 3" className="absolute inset-0 size-full" aria-hidden="true">
        <polyline fill="none" stroke="currentColor" className="text-rose" strokeWidth={0.06} strokeLinecap="round" strokeLinejoin="round"
          points={[...path.map((i) => c(i).join(",")), ...(tip && path.length ? [tip.join(",")] : [])].join(" ")} />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={c(i)[0]} cy={c(i)[1]} r={path.includes(i) ? 0.12 : 0.08} className={path.includes(i) ? "fill-rose" : "fill-ink/25"} />
        ))}
      </svg>
    </div>
  );
}
