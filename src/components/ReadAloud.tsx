"use client";
// "Read to me": reads the current screen aloud, one piece at a time, highlighting what is being
// read, for blind, low-vision or non-literate users. Tap any text while it's on to jump there.
// Voice: the device's own voice for the language when it has one; otherwise our /api/tts
// fallback (Amharic). Private screens (vault items, chat messages) are never sent to the online
// voice: anything inside [data-private] is skipped when the online voice is in use.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n, useTx } from "@/lib/i18n";
import { Icon } from "./ui";

const SEL = "h1,h2,h3,h4,p,li,label,blockquote,summary,dt,dd,[data-read]";
const BCP: Record<string, string> = { am: "am", om: "om", ti: "ti", so: "so", aa: "aa", en: "en" };

function collect(root: HTMLElement) {
  const all = [...root.querySelectorAll<HTMLElement>(SEL)];
  return all.filter((el) => {
    if (!el.offsetParent && getComputedStyle(el).position !== "fixed") return false;
    if (el.closest("[data-noread]")) return false;
    if (el.querySelector(SEL)) return false; // read the innermost pieces only
    return (el.innerText ?? "").trim().length > 1;
  });
}

function pieces(text: string, max = 190) {
  const out: string[] = [];
  for (const s of text.split(/(?<=[.!?።፧፣,;:\n])\s+/)) {
    if (s.length <= max) { out.push(s); continue; }
    for (let i = 0; i < s.length; i += max) out.push(s.slice(i, i + max));
  }
  return out.filter((s) => s.trim());
}

export default function ReadAloud() {
  const { lang } = useI18n();
  const tx = useTx();
  const [on, setOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(0.95);
  const [note, setNote] = useState<string | null>(null);
  const els = useRef<HTMLElement[]>([]);
  const idx = useRef(0);
  const token = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  const voiceFor = useCallback(() => {
    if (!("speechSynthesis" in window)) return null;
    return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(BCP[lang])) ?? null;
  }, [lang]);

  const clearMark = () => document.querySelectorAll(".reading").forEach((e) => e.classList.remove("reading"));

  const stop = useCallback(() => {
    token.current++;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    audio.current?.pause();
    clearMark();
    setOn(false); setPaused(false); setNote(null);
  }, []);

  const speakText = useCallback(async (text: string, my: number) => {
    const v = voiceFor();
    if (v || lang === "en") {
      await new Promise<void>((res) => {
        const u = new SpeechSynthesisUtterance(text);
        if (v) u.voice = v;
        u.lang = v?.lang ?? (lang === "en" ? "en-US" : lang);
        u.rate = rate;
        u.onend = () => res(); u.onerror = () => res();
        speechSynthesis.speak(u);
      });
      return true;
    }
    // Online fallback, sentence by sentence (the endpoint takes ~200 characters at a time).
    for (const part of pieces(text)) {
      if (my !== token.current) return false;
      const ok = await new Promise<boolean>((res) => {
        const a = new Audio(`/api/tts?lang=${lang}&text=${encodeURIComponent(part)}`);
        audio.current = a;
        a.playbackRate = rate;
        a.onended = () => res(true); a.onerror = () => res(false);
        a.play().catch(() => res(false));
      });
      if (!ok) {
        // No online voice for this language: read it with the device's default voice instead.
        setNote(tx("No voice for this language here. Using the default voice.", "ለዚህ ቋንቋ ድምፅ የለም። በነባሪው ድምፅ እያነበበ ነው።"));
        await new Promise<void>((res) => { const u = new SpeechSynthesisUtterance(part); u.rate = rate; u.onend = () => res(); u.onerror = () => res(); speechSynthesis.speak(u); });
      }
    }
    return true;
  }, [voiceFor, lang, rate, tx]);

  const run = useCallback(async (from: number) => {
    const my = ++token.current;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    audio.current?.pause();
    const online = !voiceFor() && lang !== "en";
    for (let i = from; i < els.current.length; i++) {
      if (my !== token.current) return;
      idx.current = i;
      const el = els.current[i];
      clearMark();
      el.classList.add("reading");
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const priv = online && el.closest("[data-private]");
      const text = priv ? tx("Private item skipped.", "የግል ንጥል ታልፏል።") : el.innerText.trim();
      await speakText(text, my);
    }
    if (my === token.current) stop();
  }, [speakText, stop, voiceFor, lang, tx]);

  const start = () => {
    const main = document.querySelector("main");
    if (!main) return;
    els.current = collect(main as HTMLElement);
    setOn(true); setPaused(false);
    void run(0);
  };

  // While reading, tapping any readable piece jumps there.
  useEffect(() => {
    if (!on) return;
    const h = (e: MouseEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>(SEL);
      const i = t ? els.current.indexOf(t) : -1;
      if (i >= 0 && !(e.target as HTMLElement).closest("button,a,input,select,textarea")) { e.preventDefault(); void run(i); }
    };
    document.addEventListener("click", h, true);
    return () => document.removeEventListener("click", h, true);
  }, [on, run]);

  // Language change or leaving the screen stops reading.
  useEffect(() => () => stop(), [lang, stop]);

  const toggle = () => {
    if (paused) { setPaused(false); if (audio.current?.paused && audio.current.src) void audio.current.play(); else speechSynthesis.resume(); }
    else { setPaused(true); speechSynthesis.pause(); audio.current?.pause(); }
  };

  return (
    <>
      <button onClick={on ? stop : start} className={`h-10 px-3 rounded-[10px] text-sm font-medium flex items-center gap-1.5 border transition-colors ${on ? "bg-ink text-white border-ink" : "border-line-2 text-ink/75 hover:bg-raised hover:text-ink"}`} aria-pressed={on} title={tx("Read this page aloud", "ይህን ገጽ አንብብልኝ")}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" /></svg>
        <span className="hidden xl:inline">{on ? tx("Stop", "አቁም") : tx("Read to me", "አንብብልኝ")}</span>
      </button>
      {/* Portalled to <body>: the header's backdrop blur would otherwise make "fixed" relative to the header. */}
      {on && createPortal(
        <div className="fixed z-50 bottom-24 xl:bottom-6 left-1/2 -translate-x-1/2 w-[min(94vw,520px)] rounded-3xl bg-ink text-white shadow-2xl p-3" data-noread role="region" aria-label={tx("Reading controls", "የንባብ መቆጣጠሪያ")}>
          <div className="flex items-center gap-2">
            <button className="size-11 rounded-full bg-white/10 grid place-items-center" onClick={() => void run(Math.max(0, idx.current - 1))} aria-label={tx("Previous", "ቀዳሚ")}>⏮</button>
            <button className="size-12 rounded-full bg-blush text-ink grid place-items-center text-lg" onClick={toggle} aria-label={paused ? tx("Resume", "ቀጥል") : tx("Pause", "ለአፍታ አቁም")}>{paused ? "▶" : "⏸"}</button>
            <button className="size-11 rounded-full bg-white/10 grid place-items-center" onClick={() => void run(Math.min(els.current.length - 1, idx.current + 1))} aria-label={tx("Next", "ቀጣይ")}>⏭</button>
            <label className="ml-2 text-xs text-white/70 flex items-center gap-1.5">{tx("Speed", "ፍጥነት")}
              <select value={rate} onChange={(e) => setRate(+e.target.value)} className="bg-white/10 rounded-lg px-1.5 py-1 text-white">
                {[0.75, 0.95, 1.15, 1.35].map((r) => <option key={r} value={r} className="text-ink">{r}×</option>)}
              </select>
            </label>
            <button className="ml-auto size-11 rounded-full bg-white/10 grid place-items-center" onClick={stop} aria-label={tx("Stop reading", "ንባብ አቁም")}><Icon name="x" /></button>
          </div>
          <p className="mt-2 text-[11px] text-white/60">{note ?? tx("Tap any text to read from there.", "ከዚያ ለማንበብ ማንኛውንም ጽሑፍ ይንኩ።")}</p>
        </div>,
        document.body,
      )}
    </>
  );
}
