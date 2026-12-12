"use client";
import { useI18n, type Key } from "@/lib/i18n";
import { useNav, type View } from "../nav";
import { Icon } from "../ui";

const OPEN: { v: View; k: Key; icon: string }[] = [
  { v: "support", k: "nav_support", icon: "phone" },
  { v: "link", k: "nav_link", icon: "link" },
  { v: "learn", k: "nav_learn", icon: "book" },
  { v: "privacy", k: "nav_privacy", icon: "shield" },
];

export default function Home() {
  const { t } = useI18n();
  const { go } = useNav();
  const tile = "min-h-28 rounded-2xl border p-5 flex flex-col justify-between text-start transition-colors";

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 md:py-16">
      <h1 className="text-2xl md:text-[2rem] font-semibold tracking-tight">{t("brand")}</h1>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {OPEN.map(({ v, k, icon }) => (
          <button key={v} onClick={() => go(v)} className={`${tile} border-line bg-white hover:bg-raised`}>
            <Icon name={icon} className="size-6 text-ink/50" />
            <span className="mt-6 text-[17px] font-medium">{t(k)}</span>
          </button>
        ))}
        <button onClick={() => go("analyze")} className={`${tile} col-span-2 bg-ink text-white border-ink hover:bg-ink-2`}>
          <Icon name="lock" className="size-6 text-white/60" />
          <span className="mt-6">
            <span className="block text-[17px] font-medium">{t("nav_private")}</span>
            <span className="mt-1 block text-sm text-white/55">{[t("nav_analyze"), t("nav_vault"), t("nav_companion"), t("nav_community")].join(" · ")}</span>
          </span>
        </button>
      </div>
    </section>
  );
}
