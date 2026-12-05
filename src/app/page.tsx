"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Calculator from "@/components/Calculator";
import AppShell from "@/components/AppShell";
import { I18nProvider } from "@/lib/i18n";
import { lockAndClear } from "@/lib/vault";
import type { Lang } from "@/lib/i18n";

export default function Page() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("am");
  // A fresh key remounts the app after a quick exit so no analysis state survives.
  const [session, setSession] = useState(0);
  const lastEsc = useRef(0);

  const exit = useCallback(() => {
    lockAndClear();
    setOpen(false);
    setSession((s) => s + 1);
    window.scrollTo(0, 0);
    // The URL never changes inside the app, so history holds only "/" (the calculator).
    history.replaceState(null, "", "/");
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const now = Date.now();
      if (now - lastEsc.current < 600) exit();
      lastEsc.current = now;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, exit]);

  if (!open) return <Calculator onUnlock={(l) => { setLang(l); setOpen(true); }} />;
  return (
    <I18nProvider key={session} initial={lang}>
      <AppShell onExit={exit} />
    </I18nProvider>
  );
}
