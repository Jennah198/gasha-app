"use client";
import { useState } from "react";
import { LANGS, useI18n, useTx, type Key } from "@/lib/i18n";
import { useVault } from "@/lib/vault";
import { NavCtx, type View } from "./nav";
import dynamic from "next/dynamic";
import { Icon } from "./ui";
import ReadAloud from "./ReadAloud";

// Each view is its own chunk, fetched when first opened, so unlocking on a slow phone only
// downloads the shell and Home.
const loading = () => <div className="mx-auto max-w-6xl px-4 py-16 text-center text-ink/40" role="status" aria-label="…">…</div>;
const Home = dynamic(() => import("./views/Home"), { loading });
const Analyze = dynamic(() => import("./views/Analyze"), { loading });
const VaultView = dynamic(() => import("./views/Vault"), { loading });
const Companion = dynamic(() => import("./views/Companion"), { loading });
const Support = dynamic(() => import("./views/Support"), { loading });
const Learn = dynamic(() => import("./views/Learn"), { loading });
const Community = dynamic(() => import("./views/Community"), { loading });
const LinkCheck = dynamic(() => import("./views/LinkCheck"), { loading });
const Privacy = dynamic(() => import("./views/Privacy"), { loading });
import { OfflineBanner } from "./Offline";

const NAV: { v: View; k: Key; icon: string }[] = [
  { v: "analyze", k: "nav_analyze", icon: "scan" },
  { v: "vault", k: "nav_vault", icon: "lock" },
  { v: "companion", k: "nav_companion", icon: "chat" },
  { v: "support", k: "nav_support", icon: "pin" },
  { v: "learn", k: "nav_learn", icon: "book" },
  { v: "community", k: "nav_community", icon: "people" },
  { v: "link", k: "nav_link", icon: "link" },
];

export default function AppShell({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>("home");
  const [intent, setIntent] = useState<string | null>(null);
  const { t, lang, setLang } = useI18n();
  const vault = useVault();
  const tx = useTx();
  const go = (v: View, i?: string) => { setView(v); setIntent(i ?? null); window.scrollTo({ top: 0 }); };

  return (
    <NavCtx.Provider value={{ view, go, exit: onExit, intent }}>
      <div lang={lang} className={`min-h-dvh pb-24 lg:pb-0 ${lang === "am" ? "am" : ""}`}>
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-line text-ink">
          <div className="mx-auto max-w-6xl flex items-center gap-3 px-4 h-16">
            <button onClick={() => go("home")} className="flex items-center gap-2 font-extrabold text-lg" aria-label={t("nav_home")}>
              <span className="grid place-items-center size-9 rounded-xl bg-blush text-rose"><Icon name="shield" className="size-5" /></span>
              <span className="hidden sm:inline font-display text-xl text-rose">{t("brand")}</span>
            </button>
            <nav className="hidden lg:flex items-center gap-0.5 ml-3 text-sm min-w-0 overflow-x-auto" aria-label="Main">
              {NAV.map((n) => (
                <button key={n.v} onClick={() => go(n.v)} className={`px-2.5 py-2 rounded-full whitespace-nowrap font-semibold transition ${view === n.v ? "bg-lilac text-rose shadow-[inset_0_0_0_1px_var(--color-lilac-2)]" : "hover:bg-lilac text-ink/75"}`}>
                  {t(n.k)}{n.v === "vault" && vault.items.length > 0 && <span className="ml-1.5 chip bg-rose text-white px-1.5 py-0">{vault.items.length}</span>}
                </button>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <ReadAloud />
              <div className="flex h-10 rounded-full border border-line bg-white p-0.5" role="radiogroup" aria-label="Language / ቋንቋ / Afaan">
                {LANGS.map((l) => (
                  <button key={l.id} role="radio" aria-checked={lang === l.id} title={l.name} onClick={() => setLang(l.id)}
                    className={`px-2.5 sm:px-3 rounded-full text-xs sm:text-sm font-semibold transition ${lang === l.id ? "bg-blush text-ink" : "text-ink/60 hover:text-ink"}`}>
                    {l.label}
                  </button>
                ))}
              </div>
              <button onClick={onExit} className="h-10 px-3 sm:px-4 rounded-full bg-rose text-white text-sm font-extrabold whitespace-nowrap hover:bg-ink transition flex items-center gap-1.5" title={t("quickExitHint")}>
                <Icon name="x" className="size-4" /> {t("quickExit")}
              </button>
            </div>
          </div>
        </header>
        <OfflineBanner />

        <main className="fade-in" key={view}>
          {view === "home" && <Home />}
          {view === "analyze" && <Analyze />}
          {view === "vault" && <VaultView />}
          {view === "companion" && <Companion />}
          {view === "support" && <Support />}
          {view === "learn" && <Learn />}
          {view === "community" && <Community />}
          {view === "link" && <LinkCheck />}
          {view === "privacy" && <Privacy />}
        </main>

        <footer className="mt-16 bg-ink text-white/70 text-sm">
          <div className="mx-auto max-w-6xl px-4 py-10 grid gap-6 md:grid-cols-3">
            <div>
              <div className="font-extrabold text-white text-lg mb-2">{t("brand")}</div>
              <p>{t("tagline")}</p>
              <p className="mt-3 text-xs">BRUH-Enat Women&apos;s Tech Innovation Hackathon 2026 · Prototype</p>
            </div>
            <div className="space-y-1">
              <button className="block hover:text-white" onClick={() => go("privacy")}>{t("nav_privacy")}</button>
              <button className="block hover:text-white" onClick={() => go("support")}>{t("nav_support")}</button>
              <button className="block hover:text-white" onClick={() => go("learn")}>{t("nav_learn")}</button>
              <button className="block hover:text-white" onClick={() => go("link")}>{t("nav_link")}</button>
              <button className="block hover:text-white" onClick={() => go("community")}>{t("nav_community")}</button>
            </div>
            <div>
              <p className="text-xs leading-relaxed">
                {tx("Not a substitute for legal, medical or counselling services. Quick exit can't erase all browser history, downloads or device traces.", "ይህ መሣሪያ የሕግ፣ የሕክምና ወይም የምክር አገልግሎትን አይተካም። ፈጥኖ ውጣ የብራውዘር ታሪክን ሙሉ በሙሉ አያጠፋም።")}
                {lang === "om" && <span className="block mt-2 text-white/45">Hiikkaan Afaan Oromoo qophii jalqabaa ti; sakatta&apos;iinsa afaan-dhalootaa eegaa jira.</span>}
              </p>
              <div className="mt-10 text-base text-white/85 font-semibold">built by femAura<span aria-label="love"> ❤️</span></div>
            </div>
          </div>
        </footer>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-line grid grid-cols-5" aria-label="Main">
          {(["analyze", "vault", "companion", "support", "community"] as View[]).map((v) => {
            const n = NAV.find((x) => x.v === v)!;
            return (
              <button key={v} onClick={() => go(v)} className={`flex flex-col items-center gap-0.5 py-2 px-0.5 text-[10.5px] leading-tight text-center font-semibold ${view === v ? "text-rose" : "text-ink/55"}`}>
                <Icon name={n.icon} className="size-6" />
                {t(n.k)}
              </button>
            );
          })}
        </nav>
      </div>
    </NavCtx.Provider>
  );
}
