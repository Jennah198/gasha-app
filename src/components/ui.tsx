"use client";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { GUIDES } from "@/lib/guides";
import type { View } from "./nav";

const PATHS: Record<string, string> = {
  shield: "M12 3l7 3v6c0 4.5-3 8.2-7 9-4-0.8-7-4.5-7-9V6l7-3z",
  scan: "M4 7V5a1 1 0 011-1h2M17 4h2a1 1 0 011 1v2M20 17v2a1 1 0 01-1 1h-2M7 20H5a1 1 0 01-1-1v-2M7 9h10M7 12h10M7 15h6",
  lock: "M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z",
  chat: "M4 5h16v11H9l-5 4V5z",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  book: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zM4 19a2 2 0 012-2h13",
  people: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 6.5M18 14a5.5 5.5 0 014 6",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  x: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M12 4l9 16H3l9-16zM12 10v4M12 17.5v.5",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  file: "M6 3h8l4 4v14H6zM14 3v4h4",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.5v.5",
  eyeOff: "M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4M6.6 6.6A17 17 0 002 12s3.5 7 10 7a9.7 9.7 0 005.4-1.6",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  mic: "M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3",
  video: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
  upload: "M12 20V9M7 14l5-5 5 5M5 4h14",
  translate: "M4 5h9M8.5 3v2M6 5c.5 3 2.5 5.5 5 7M11 5c-.8 3.5-3.2 6.5-6.5 8M13 21l4-9 4 9M14.5 18h5",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14",
  menu: "M4 7h16M4 12h16M4 17h16",
  volume: "M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 010 7",
};

export function Icon({ name, className = "size-5" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.info} />
    </svg>
  );
}

export function StatusTag({ kind }: { kind: "working" | "prototype" }) {
  const { t } = useI18n();
  return kind === "working" ? (
    <span className="chip bg-white text-[#11785d] border border-mint/40"><span className="size-1.5 rounded-full bg-mint" />{t("working")}</span>
  ) : (
    <span className="chip bg-white text-[#8a5800] border border-amber/50"><span className="size-1.5 rounded-full bg-amber" />{t("prototype")}</span>
  );
}

/** Short "what this page is for / how to use it" box, in the current language. */
export function PageGuide({ view, className = "max-w-2xl" }: { view: View; className?: string }) {
  const { lang } = useI18n();
  const g = GUIDES[view];
  const L = {
    purpose: { en: "What this page is for", am: "ይህ ገጽ ለምንድን ነው", om: "Fuulli kun maaliif" },
    how: { en: "How to use it", am: "እንዴት እንደሚጠቀሙበት", om: "Akkamitti itti fayyadamta" },
  };
  return (
    <aside className={`mt-6 rounded-2xl border-2 border-rose bg-rose/10 p-4 md:p-5 text-[15px] shadow-[0_6px_20px_-8px_rgba(232,51,109,.45)] ${className}`} aria-label={L.how[lang]}>
      <div className="flex items-start gap-2.5">
        <span className="size-9 shrink-0 rounded-xl bg-rose text-white grid place-items-center"><Icon name="info" className="size-5" /></span>
        <div>
          <div className="text-sm font-extrabold uppercase tracking-wide text-rose">{L.purpose[lang]}</div>
          <p className="mt-1 font-bold text-ink">{g.purpose[lang]}</p>
          <div className="mt-3 text-sm font-extrabold uppercase tracking-wide text-rose">{L.how[lang]}</div>
          <ol className="mt-1 space-y-1 list-decimal pl-5 text-ink/80">
            {g.steps.map((s, i) => <li key={i}>{s[lang]}</li>)}
          </ol>
        </div>
      </div>
    </aside>
  );
}

export function PageHead({ title, sub, tag, children, img, imgAlt = "", bg = false, eyebrow, guide }: { title: string; sub?: string; tag?: "working" | "prototype"; children?: ReactNode; img?: string; imgAlt?: string; bg?: boolean; eyebrow?: string; guide?: View }) {
  if (img && bg) {
    // Full-bleed photo background with a soft pink veil so text stays readable.
    return (
      <section className="relative overflow-hidden border-b border-line">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt={imgAlt} className="absolute inset-0 size-full object-cover object-[50%_35%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/40 md:to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 md:py-20">
          <div className="max-w-xl">
            {eyebrow && <div className="eyebrow mb-3">{eyebrow}</div>}
            {tag && <div className="mb-3"><StatusTag kind={tag} /></div>}
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">{title}</h1>
            {sub && <p className="mt-3 text-ink/75 text-lg">{sub}</p>}
            {children}
            {guide && <PageGuide view={guide} />}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="hero-bg border-b border-line">
      <div className={`mx-auto max-w-6xl px-4 py-10 md:py-14 ${img ? "grid md:grid-cols-[1.25fr_.75fr] gap-8 items-center" : ""}`}>
        <div>
          {eyebrow && <div className="eyebrow mb-3">{eyebrow}</div>}
          {tag && <div className="mb-3"><StatusTag kind={tag} /></div>}
          <h1 className="text-3xl md:text-[2.75rem] md:leading-[1.1] font-extrabold tracking-tight">{title}</h1>
          {sub && <p className="mt-3 max-w-2xl text-ink/70 text-lg">{sub}</p>}
          {children}
          {guide && <PageGuide view={guide} />}
        </div>
        {img && (
          <div className="photo hidden md:block aspect-[4/3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt={imgAlt} className="size-full object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}

/** Password input with a show/hide toggle, so people can check what they typed. */
export function SecretInput({ value, onChange, placeholder, autoComplete = "off", className = "" }: { value: string; onChange: (v: string) => void; placeholder?: string; autoComplete?: string; className?: string }) {
  const [show, setShow] = useState(false);
  const { lang } = useI18n();
  const label = show ? (lang === "am" ? "ደብቅ" : lang === "om" ? "Dhoksi" : "Hide") : lang === "am" ? "አሳይ" : lang === "om" ? "Agarsiisi" : "Show";
  return (
    <div className={`relative ${className}`}>
      <input type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full rounded-xl border border-line px-3 pr-24 h-12 bg-white" spellCheck={false} autoCapitalize="off" />
      <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="absolute right-1.5 top-1.5 h-9 px-3 rounded-lg text-sm font-semibold text-rose hover:bg-lilac flex items-center gap-1.5">
        <Icon name={show ? "eyeOff" : "eye"} className="size-4" />{label}
      </button>
    </div>
  );
}
