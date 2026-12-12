"use client";
import { useEffect, useState } from "react";
import { LANGS, useI18n, useTx, type Key } from "@/lib/i18n";
import { openWithLock, useVault } from "@/lib/vault";
import { NavCtx, PRIVATE, PUBLIC, type View } from "./nav";
import PrivateGate from "./PrivateGate";
import { removeLock } from "@/lib/applock";
import { signOut } from "@/lib/account";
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

// Offline: once the shell is up, download every view (and the map library) in the background so the
// service worker caches them. After that the whole app opens without internet; only things that
// truly need it (chat with AI, community, maps, videos, sign-in) ask for a connection.
const VIEWS = [() => import("./views/Home"), () => import("./views/Support"), () => import("./views/LinkCheck"), () => import("./views/Learn"), () => import("./views/Privacy"),
  () => import("./views/Analyze"), () => import("./views/Vault"), () => import("./views/Companion"), () => import("./views/Community"), () => import("./views/SafeRoute"),
  () => import("leaflet"), () => import("leaflet/dist/leaflet.css")];
function useWarmOffline() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !navigator.onLine) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 2000));
    const id = idle(async () => {
      for (const load of VIEWS) await load().catch(() => {});
      // Files fetched before the worker took control on a first visit: hand their URLs over.
      const reg = await navigator.serviceWorker?.ready;
      reg?.active?.postMessage({ type: "cache-urls", urls: performance.getEntriesByType("resource").map((e) => e.name) });
    });
    return () => (window.cancelIdleCallback ?? clearTimeout)(id as number);
  }, []);
}

const NAV: { v: View; k: Key; icon: string }[] = [
  { v: "support", k: "nav_support", icon: "phone" },
  { v: "link", k: "nav_link", icon: "link" },
  { v: "learn", k: "nav_learn", icon: "book" },
  { v: "privacy", k: "nav_privacy", icon: "shield" },
  { v: "analyze", k: "nav_analyze", icon: "scan" },
  { v: "vault", k: "nav_vault", icon: "file" },
  { v: "companion", k: "nav_companion", icon: "chat" },
  { v: "community", k: "nav_community", icon: "people" },
];
const item = (v: View) => NAV.find((n) => n.v === v)!;

export default function AppShell({ onExit }: { onExit: () => void }) {
  useWarmOffline();
  const [view, setView] = useState<View>("home");
  const [intent, setIntent] = useState<string | null>(null);
  const { t, lang, setLang } = useI18n();
  const vault = useVault();
  const tx = useTx();
  // In memory only: quick exit remounts the shell, so the private section locks again.
  const [unlocked, setUnlocked] = useState(false);
  const inPrivate = PRIVATE.includes(view);
  const go = (v: View, i?: string) => { setView(v); setIntent(i ?? null); window.scrollTo({ top: 0 }); };
  const out = async () => { removeLock(); await signOut(); setUnlocked(false); go("home"); };
  const tab = (v: View, active: boolean) => `h-9 px-3 rounded-lg whitespace-nowrap font-medium flex items-center gap-2 transition-colors ${active ? "bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line)]" : "hover:bg-raised text-ink/65 hover:text-ink"}`;

  return (
    <NavCtx.Provider value={{ view, go, exit: onExit, intent }}>
      <div lang={lang} className={`min-h-dvh pb-24 lg:pb-0 ${lang === "am" ? "am" : ""}`}>
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-line text-ink">
          <div className="mx-auto max-w-6xl flex items-center gap-2 sm:gap-3 px-3 sm:px-4 h-16">
            <button onClick={() => go("home")} className="flex items-center gap-2 rounded-[10px]" aria-label={t("nav_home")}>
              <span className="grid place-items-center size-9 rounded-[10px] bg-blush text-rose"><Icon name="shield" className="size-5" /></span>
              <span className="hidden sm:inline text-lg font-semibold tracking-tight text-ink">{t("brand")}</span>
            </button>
            <nav className="hidden lg:flex items-center gap-0.5 ml-3 text-sm min-w-0" aria-label="Main">
              {PUBLIC.map((v) => (
                <button key={v} onClick={() => go(v)} aria-current={view === v ? "page" : undefined} className={tab(v, view === v)}>{t(item(v).k)}</button>
              ))}
              <span className="mx-1.5 h-5 w-px bg-line" aria-hidden="true" />
              <button onClick={() => go("analyze")} aria-current={inPrivate ? "page" : undefined} className={tab("analyze", inPrivate)}>
                <Icon name="lock" className="size-4" />{t("nav_private")}
              </button>
            </nav>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ReadAloud />
              <label className="relative h-10 rounded-[10px] border border-line-2 bg-white flex items-center gap-1.5 ps-2.5 pe-2 text-sm font-medium text-ink">
                <Icon name="globe" className="size-4 text-ink/50" />
                <select value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} aria-label="Language / ቋንቋ / Afaan / Luqadda" className="appearance-none bg-transparent pe-1 outline-none cursor-pointer">
                  {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <button onClick={onExit} className="h-10 px-3 sm:px-4 rounded-[10px] bg-rose text-white text-sm font-semibold whitespace-nowrap hover:bg-ink transition-colors flex items-center gap-1.5" title={t("quickExitHint")}>
                <Icon name="x" className="size-4" /> {t("quickExit")}
              </button>
            </div>
          </div>
        </header>
        <OfflineBanner />

        {inPrivate && unlocked && (
          <div className="border-b border-line bg-white">
            <nav className="mx-auto max-w-6xl px-2 sm:px-4 flex items-stretch sm:items-center gap-0.5 sm:h-12 text-sm" aria-label={t("nav_private")}>
              {PRIVATE.map((v) => (
                <button key={v} onClick={() => go(v)} aria-current={view === v ? "page" : undefined}
                  className={`flex-1 sm:flex-none min-w-0 py-2 sm:py-0 sm:h-9 sm:px-3 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[11px] sm:text-sm font-medium transition-colors ${view === v ? "text-ink sm:bg-raised sm:shadow-[inset_0_0_0_1px_var(--color-line)]" : "text-ink/55 hover:text-ink sm:hover:bg-raised"}`}>
                  <Icon name={item(v).icon} className="size-5 sm:size-4" />
                  <span className="truncate max-w-full">{t(item(v).k)}{v === "vault" && vault.items.length > 0 && <span className="ms-1 tabular-nums text-ink/45">{vault.items.length}</span>}</span>
                </button>
              ))}
              <button onClick={out} aria-label={t("sign_out")} title={t("sign_out")} className="sm:ml-auto shrink-0 w-11 sm:w-auto sm:h-9 sm:px-3 rounded-lg text-ink/55 hover:text-ink hover:bg-raised flex items-center justify-center gap-2">
                <Icon name="logout" className="size-5 sm:size-4" /><span className="hidden sm:inline">{t("sign_out")}</span>
              </button>
            </nav>
          </div>
        )}

        <main className="fade-in" key={inPrivate && !unlocked ? "gate" : view}>
          {inPrivate && !unlocked ? <PrivateGate onUnlock={(secret) => { void openWithLock(secret); setUnlocked(true); }} /> : (
            <>
              {view === "home" && <Home />}
              {view === "analyze" && <Analyze />}
              {view === "vault" && <VaultView />}
              {view === "companion" && <Companion />}
              {view === "support" && <Support />}
              {view === "learn" && <Learn />}
              {view === "community" && <Community />}
              {view === "link" && <LinkCheck />}
              {view === "privacy" && <Privacy />}
            </>
          )}
        </main>

        <footer className="mt-16 border-t border-line text-sm text-ink/50">
          <div className="mx-auto max-w-6xl px-4 py-8 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <p className="max-w-xl text-xs leading-5">
              {tx("Not a substitute for legal, medical or counselling services. Quick exit can't erase all browser history, downloads or device traces.", "ይህ መሣሪያ የሕግ፣ የሕክምና ወይም የምክር አገልግሎትን አይተካም። ፈጥኖ ውጣ የብራውዘር ታሪክን ሙሉ በሙሉ አያጠፋም።")}
            </p>
            <span className="text-xs shrink-0">{t("brand")} · femAura</span>
          </div>
        </footer>

        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)]" aria-label="Main">
          {[...PUBLIC, "analyze" as View].map((v) => {
            const priv = v === "analyze";
            const active = priv ? inPrivate : view === v;
            return (
              <button key={v} onClick={() => go(v)} aria-current={active ? "page" : undefined} className={`min-h-16 flex flex-col items-center justify-center gap-1 py-2 px-0.5 text-[11px] leading-tight text-center font-medium ${active ? "text-rose" : "text-ink/55"}`}>
                <Icon name={priv ? "lock" : item(v).icon} className="size-6" />
                <span className="line-clamp-2">{priv ? t("nav_private") : t(item(v).k)}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </NavCtx.Provider>
  );
}
