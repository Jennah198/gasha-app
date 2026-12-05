"use client";
import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";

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
    <span className="chip bg-mint/12 text-mint border border-mint/30"><span className="size-1.5 rounded-full bg-mint" />{t("working")}</span>
  ) : (
    <span className="chip bg-amber/15 text-[#9a6200] border border-amber/40"><span className="size-1.5 rounded-full bg-amber" />{t("prototype")}</span>
  );
}

export function PageHead({ title, sub, tag, children }: { title: string; sub?: string; tag?: "working" | "prototype"; children?: ReactNode }) {
  return (
    <section className="bg-lilac border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        {tag && <div className="mb-3"><StatusTag kind={tag} /></div>}
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-ink/70 text-lg">{sub}</p>}
        {children}
      </div>
    </section>
  );
}
