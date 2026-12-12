"use client";
import { useRef, useState } from "react";
import { useI18n, useTx, type Key } from "@/lib/i18n";
import { useNav, type View } from "../nav";
import { Icon } from "../ui";

const LINES = [
  { n: "991", en: "Police", am: "ፖሊስ" },
  { n: "907", en: "Ambulance (Addis)", am: "አምቡላንስ (አ.አ)" },
  { n: "7711", en: "EWLA: free legal support for women", am: "ኢሴሕባማ፡ ለሴቶች ነጻ የሕግ ድጋፍ" },
];

const OPEN: { v: View; k: Key; icon: string; en: string; am: string }[] = [
  { v: "support", k: "nav_support", icon: "phone", en: "Services near you", am: "በአቅራቢያዎ ያሉ አገልግሎቶች" },
  { v: "link", k: "nav_link", icon: "link", en: "Is this link safe?", am: "ይህ ሊንክ ደህንነቱ የተጠበቀ ነው?" },
  { v: "learn", k: "nav_learn", icon: "book", en: "Your rights, explained", am: "መብቶችዎ በቀላሉ" },
  { v: "privacy", k: "nav_privacy", icon: "shield", en: "What happens to your data", am: "በመረጃዎ ላይ ምን ይሆናል" },
];

/** Copies text. Falls back to a hidden textarea where the Clipboard API is blocked (plain http, old browsers). */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
}

function HelpLine({ n, label }: { n: string; label: string }) {
  const tx = useTx();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const copy = async () => {
    if (!(await copyText(n))) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };
  return (
    <li className="flex items-stretch gap-1 rounded-xl border border-[#f3dbe2] bg-white">
      <a href={`tel:${n}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-4 hover:bg-tint-rose/60 transition-colors">
        <Icon name="phone" className="size-[18px] shrink-0 text-rose" />
        <span className="text-2xl font-semibold tabular-nums">{n}</span>
        <span className="min-w-0 text-sm leading-5 text-ink/70">{label}</span>
      </a>
      <button onClick={() => void copy()} aria-label={`${tx("Copy", "ቅዳ")} ${n}`}
        className="flex min-w-14 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-medium text-rose hover:bg-tint-rose/60 transition-colors">
        <Icon name={copied ? "check" : "copy"} className="size-[18px]" />
        <span className={copied ? "" : "sr-only"} aria-live="polite">{copied ? tx("Copied", "ተቀድቷል") : ""}</span>
      </button>
    </li>
  );
}

export default function Home() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const { go } = useNav();
  const pick = (x: { en: string; am: string }) => tx(x.en, x.am);

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 md:py-12 grid gap-4 md:grid-cols-[1.1fr_1fr] md:gap-6 md:items-start">
      <div className="rounded-2xl border border-[#f6d3dd] bg-tint-rose p-5 text-ink md:p-6">
        <h1 className="text-2xl font-semibold leading-8">{t("cta_help")}</h1>
        <p className="mt-1 text-[15px] text-ink/70">{tx("Tap to call, or copy the number. Call only if it is safe", "ለመደወል ይንኩ ወይም ቁጥሩን ይቅዱ። ደህንነትዎ ከተጠበቀ ብቻ ይደውሉ")}</p>
        <ul className="mt-4 space-y-2">
          {LINES.map((l) => <HelpLine key={l.n} n={l.n} label={pick(l)} />)}
        </ul>
        <button onClick={() => go("support")} className="mt-4 flex min-h-11 items-center gap-2 text-[15px] font-medium text-rose underline underline-offset-4">
          {tx("Find a safe place near you", "በአቅራቢያዎ ደህንነቱ የተጠበቀ ቦታ ያግኙ")} <Icon name="arrow" className="size-[18px]" />
        </button>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {OPEN.map((o) => (
            <button key={o.v} onClick={() => go(o.v)} className="min-h-24 rounded-xl border border-line bg-white p-4 text-start hover:bg-raised transition-colors">
              <Icon name={o.icon} className="size-[18px] text-ink/60" />
              <span className="mt-3 block text-base font-medium">{t(o.k)}</span>
              <span className="mt-0.5 block text-sm leading-5 text-ink/65">{pick(o)}</span>
            </button>
          ))}
        </div>
        <button onClick={() => go("analyze")} className="flex min-h-16 w-full items-center gap-3 rounded-xl bg-raised p-4 text-start hover:bg-line transition-colors">
          <Icon name="lock" className="size-[18px] shrink-0 text-ink/60" />
          <span className="min-w-0">
            <span className="block text-base font-medium">{t("nav_private")}</span>
            <span className="block text-sm text-ink/65">{[t("nav_analyze"), t("nav_vault"), t("nav_companion"), t("nav_community")].join(lang === "am" ? "፣ " : ", ")}</span>
          </span>
          <Icon name="arrow" className="ms-auto size-[18px] shrink-0 text-ink/50" />
        </button>
      </div>
    </section>
  );
}
