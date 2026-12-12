"use client";
import { useState, type ReactNode } from "react";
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
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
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
  siren: "M7 18v-6a5 5 0 0110 0v6M5 21h14M5 18h14M12 3v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  key: "M15 4.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM11.8 11.7L4 19.5M6.5 17l2.5 2.5M4 19.5l2 2",
  grid: "M6 4.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM12 4.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM18 4.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM6 10.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM12 10.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM18 10.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM6 16.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM12 16.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2zM18 16.9a1.1 1.1 0 110 2.2 1.1 1.1 0 010-2.2z",
  hash: "M5 9h14M5 15h14M10 4L8 20M16 4l-2 16",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  heart: "M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z",
  moon: "M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z",
  play: "M8 5v14l11-7z",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4.2-4.2",
  chevron: "M9 6l6 6-6 6",
  home: "M4 11l8-7 8 7M6 9.5V20h12V9.5",
  bell: "M6 16V11a6 6 0 0112 0v5l1.5 2h-15L6 16zM10 20a2 2 0 004 0",
  at: "M16 12a4 4 0 11-8 0 4 4 0 018 0zM16 12v1.5a2.5 2.5 0 005 0V12a9 9 0 10-3.5 7.1",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  reply: "M10 8L4 13l6 5M4 13h10a6 6 0 016 6",
  route: "M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM6 15V9a3 3 0 013-3h7M18 9v6a3 3 0 01-3 3H8",
  locate: "M12 19a7 7 0 100-14 7 7 0 000 14zM12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M2 12h3M19 12h3",
  globe: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z",
};

export function Icon({ name, className = "size-5" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.info} />
    </svg>
  );
}

/** Page title, with optional controls under it and an optional photo beside it. */
export function PageHead({ title, children, img, imgAlt = "" }: { title: string; children?: ReactNode; img?: string; imgAlt?: string }) {
  return (
    <section className="border-b border-line">
      <div className={`mx-auto max-w-6xl px-4 py-8 md:py-10 ${img ? "grid md:grid-cols-[1.25fr_.75fr] gap-8 items-center" : ""}`}>
        <div>
          <h1 className="text-2xl md:text-[2rem] md:leading-10 font-semibold tracking-tight">{title}</h1>
          {children}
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
      <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="absolute right-1.5 top-1.5 h-9 px-3 rounded-lg text-sm font-medium text-rose hover:bg-lilac flex items-center gap-1.5">
        <Icon name={show ? "eyeOff" : "eye"} className="size-4" />{label}
      </button>
    </div>
  );
}
