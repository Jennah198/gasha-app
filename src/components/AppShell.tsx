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

const BAR: View[] = ["analyze", "vault", "companion", "support"];
const MORE: View[] = ["community", "learn", "link"];

export default function AppShell({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>("home");
  const [intent, setIntent] = useState<string | null>(null);
  const { t, lang, setLang } = useI18n();
  const vault = useVault();
  const tx = useTx();
  const [moreOpen, setMoreOpen] = useState(false);
  const inMore = MORE.includes(view) || view === "privacy";
  const go = (v: View, i?: string) => { setMoreOpen(false); setView(v); setIntent(i ?? null); window.scrollTo({ top: 0 }); };

  return (
    <NavCtx.Provider value={{ view, go, exit: onExit, intent }}>
      <div lang={lang} className={`min-h-dvh pb-24 xl:pb-0 ${lang === "am" ? "am" : ""}`}>
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-line text-ink">
          <div className="mx-auto max-w-6xl flex items-center gap-2 sm:gap-3 px-3 sm:px-4 h-16">
            <button onClick={() => go("home")} className="flex items-center gap-2 rounded-[10px]" aria-label={t("nav_home")}>
              <span className="grid place-items-center size-9 rounded-[10px] bg-blush text-rose"><Icon name="shield" className="size-5" /></span>
              <span className="hidden sm:inline text-lg font-semibold tracking-tight text-ink">{t("brand")}</span>
            </button>
            <nav className="hidden xl:flex items-center gap-0.5 ml-3 text-sm min-w-0 overflow-x-auto" aria-label="Main">
              {NAV.map((n) => (
                <button key={n.v} onClick={() => go(n.v)} aria-current={view === n.v ? "page" : undefined} className={`h-9 px-3 rounded-lg whitespace-nowrap font-medium transition-colors ${view === n.v ? "bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line)]" : "hover:bg-raised text-ink/65 hover:text-ink"}`}>
                  {t(n.k)}{n.v === "vault" && vault.items.length > 0 && <span className="ml-1.5 text-xs tabular-nums text-ink/45">{vault.items.length}</span>}
                </button>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ReadAloud />
              {/* Narrow phones: a compact native picker so the header never pushes Quick exit off screen. */}
              <select value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} aria-label="Language / ቋንቋ / Afaan"
                className="min-[400px]:hidden h-10 rounded-[10px] border border-line-2 bg-white px-2.5 text-sm font-medium text-ink">
                {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
              <div className="hidden min-[400px]:flex h-10 rounded-[10px] border border-line-2 bg-white p-1" role="radiogroup" aria-label="Language / ቋንቋ / Afaan">
                {LANGS.map((l) => (
                  <button key={l.id} role="radio" aria-checked={lang === l.id} title={l.name} onClick={() => setLang(l.id)}
                    className={`px-2.5 sm:px-3 rounded-md text-xs sm:text-sm font-medium transition-colors ${lang === l.id ? "bg-blush text-ink" : "text-ink/55 hover:text-ink"}`}>
                    {l.label}
                  </button>
                ))}
              </div>
              <button onClick={onExit} className="h-10 px-3 sm:px-4 rounded-[10px] bg-rose text-white text-sm font-semibold whitespace-nowrap hover:bg-ink transition-colors flex items-center gap-1.5" title={t("quickExitHint")}>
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
              <div className="font-semibold text-white text-lg mb-2">{t("brand")}</div>
              <p>{t("tagline")}</p>
              <p className="mt-3 text-xs">BRUH-Enat Women&apos;s Tech Innovation Hackathon 2026 · Prototype</p>
            </div>
            <div className="space-y-1">
              <button className="block py-1 hover:text-white transition-colors" onClick={() => go("privacy")}>{t("nav_privacy")}</button>
              <button className="block py-1 hover:text-white transition-colors" onClick={() => go("support")}>{t("nav_support")}</button>
              <button className="block py-1 hover:text-white transition-colors" onClick={() => go("learn")}>{t("nav_learn")}</button>
              <button className="block py-1 hover:text-white transition-colors" onClick={() => go("link")}>{t("nav_link")}</button>
              <button className="block py-1 hover:text-white transition-colors" onClick={() => go("community")}>{t("nav_community")}</button>
            </div>
            <div>
              <p className="text-xs leading-relaxed">
                {tx("Not a substitute for legal, medical or counselling services. Quick exit can't erase all browser history, downloads or device traces.", "ይህ መሣሪያ የሕግ፣ የሕክምና ወይም የምክር አገልግሎትን አይተካም። ፈጥኖ ውጣ የብራውዘር ታሪክን ሙሉ በሙሉ አያጠፋም።")}
                {lang === "om" && <span className="block mt-2 text-white/45">Hiikkaan Afaan Oromoo qophii jalqabaa ti; sakatta&apos;iinsa afaan-dhalootaa eegaa jira.</span>}
              </p>
              <div className="mt-8 text-sm text-white/70">built by femAura</div>
            </div>
          </div>
        </footer>

        {/* Mobile bottom nav: four main sections + "More" for everything else, so every section is reachable below lg. */}
        {moreOpen && (
          <div className="xl:hidden fixed inset-0 z-40 bg-ink/40" onClick={() => setMoreOpen(false)}>
            <div id="more-sheet" role="dialog" aria-modal="true" aria-label={t("nav_more")} onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] rounded-t-[20px] bg-white p-4 shadow-[0_-8px_24px_rgba(31,26,46,.08)] max-h-[70dvh] overflow-y-auto">
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {([...MORE, "privacy"] as View[]).map((v) => {
                  const n = NAV.find((x) => x.v === v);
                  const label = v === "privacy" ? t("nav_privacy") : t(n!.k);
                  return (
                    <li key={v}>
                      <button onClick={() => go(v)} aria-current={view === v ? "page" : undefined}
                        className={`w-full min-h-14 flex items-center gap-3 rounded-xl border px-4 text-start font-medium ${view === v ? "border-line-2 bg-raised text-ink" : "border-line text-ink"}`}>
                        <Icon name={n?.icon ?? "shield"} className="size-5 shrink-0" />{label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
        <nav className="xl:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)]" aria-label="Main">
          {BAR.map((v) => {
            const n = NAV.find((x) => x.v === v)!;
            return (
              <button key={v} onClick={() => go(v)} aria-current={view === v ? "page" : undefined} className={`relative min-h-16 flex flex-col items-center justify-center gap-0.5 py-2 px-0.5 text-[11px] leading-tight text-center font-medium ${view === v && !moreOpen ? "text-rose" : "text-ink/55"}`}>
                <Icon name={n.icon} className="size-6" />
                <span className="line-clamp-2">{t(n.k)}</span>
                {v === "vault" && vault.items.length > 0 && <span className="absolute top-1 right-[calc(50%-1.25rem)] min-w-4 h-4 px-1 rounded-full bg-ink text-white text-[10px] leading-4 tabular-nums">{vault.items.length}</span>}
              </button>
            );
          })}
          <button onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen} aria-controls="more-sheet"
            className={`min-h-16 flex flex-col items-center justify-center gap-0.5 py-2 px-0.5 text-[11px] leading-tight text-center font-medium ${moreOpen || inMore ? "text-rose" : "text-ink/55"}`}>
            <Icon name={moreOpen ? "x" : "menu"} className="size-6" />
            {t("nav_more")}
          </button>
        </nav>
      </div>
    </NavCtx.Provider>
  );
}
