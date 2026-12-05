"use client";
import { useEffect, useMemo, useState } from "react";
import { PLACES } from "@/data/places";
import { useI18n, usePick, useTx } from "@/lib/i18n";
import { addItem, clearAll, destroyDeviceVault, enableDeviceVault, exportItems, hasDeviceVault, recordReferral, removeItem, unlockDeviceVault, updateItem, useVault, type VaultItem } from "@/lib/vault";
import { Icon, PageHead } from "../ui";
import { useNav } from "../nav";

export default function VaultView() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const pickName = (p?: { name_en: string }) => (p ? pick(p, "name") : "");
  const { go } = useNav();
  const v = useVault();
  const [deviceExists, setDeviceExists] = useState(false);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState({ title: "", body: "", date: "", incident: "" });
  const [referral, setReferral] = useState<null | { service: string; purpose: string; days: number; step: "form" | "preview" | "done" }>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => { void hasDeviceVault().then(setDeviceExists); }, [v.mode]);

  const groups = useMemo(() => {
    const g = new Map<string, VaultItem[]>();
    [...v.items].sort((a, b) => (a.event_date ?? a.saved_at).localeCompare(b.event_date ?? b.saved_at)).forEach((i) => g.set(i.incident || tx("Unlabelled", "ያልተሰየመ"), [...(g.get(i.incident || tx("Unlabelled", "ያልተሰየመ")) ?? []), i]));
    return [...g.entries()];
  }, [v.items, tx]);

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const sel = v.items.filter((i) => selected.has(i.id));
  const services = PLACES.filter((p) => p.category !== "emergency");

  return (
    <>
      <PageHead tag="working" title={tx("My private vault", "የግል ማስቀመጫዬ")} sub={tx("Only what you chose to save. Nobody else, including us, can see it.", "እርስዎ ለማስቀመጥ የመረጡት ብቻ። እኛን ጨምሮ ማንም ሊያየው አይችልም።")} />
      <div className="mx-auto max-w-6xl px-4 py-8 grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost" onClick={() => setNoteOpen(!noteOpen)}><Icon name="file" /> {t("add_note")}</button>
            <button className="btn btn-ghost" disabled={!v.items.length} onClick={() => exportItems(sel.length ? sel.map((i) => i.id) : undefined)}><Icon name="download" /> {t("export")}{sel.length ? ` (${sel.length})` : ""}</button>
            <button className="btn btn-primary" disabled={!sel.length} onClick={() => setReferral({ service: services[0].id, purpose: "", days: 7, step: "form" })}><Icon name="arrow" /> {t("refer")}{sel.length ? ` (${sel.length})` : ""}</button>
          </div>

          {noteOpen && (
            <form className="card p-5 grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (!note.body.trim()) return; await addItem({ type: "note", title: note.title || tx("Note", "ማስታወሻ"), body: note.body, event_date: note.date || null, incident: note.incident, source: tx("Written by me", "በእኔ የተጻፈ") }); setNote({ title: "", body: "", date: "", incident: "" }); setNoteOpen(false); }}>
              <div className="grid sm:grid-cols-3 gap-3">
                <input className="rounded-xl border border-line px-3 h-11" placeholder={tx("Title", "ርዕስ")} value={note.title} onChange={(e) => setNote({ ...note, title: e.target.value })} />
                <input className="rounded-xl border border-line px-3 h-11" placeholder={tx("Incident label", "የክስተት መለያ")} value={note.incident} onChange={(e) => setNote({ ...note, incident: e.target.value })} />
                <input type="date" className="rounded-xl border border-line px-3 h-11" value={note.date} onChange={(e) => setNote({ ...note, date: e.target.value })} aria-label={tx("Date it happened", "የሆነበት ቀን")} />
              </div>
              <textarea className="rounded-xl border border-line p-3" rows={4} placeholder={tx("What happened, in your own words…", "የሆነውን በራስዎ ቃል…")} value={note.body} onChange={(e) => setNote({ ...note, body: e.target.value })} />
              <button className="btn btn-dark w-fit">{tx("Save note", "ማስታወሻ አስቀምጥ")}</button>
            </form>
          )}

          {v.items.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="mx-auto size-14 rounded-2xl bg-lilac grid place-items-center"><Icon name="lock" className="size-7 text-ink/60" /></div>
              <p className="mt-4 text-ink/70">{t("vault_empty")}</p>
              <button className="btn btn-primary mt-5" onClick={() => go("analyze")}>{t("cta_analyze")}</button>
            </div>
          ) : (
            groups.map(([incident, items]) => (
              <section key={incident} className="card p-5">
                <h2 className="font-bold flex items-center gap-2"><Icon name="clock" className="size-4 text-rose" />{incident} <span className="text-ink/40 font-normal text-sm">· {items.length}</span></h2>
                <ol className="mt-4 relative border-l-2 border-lilac-2 ml-2 space-y-4">
                  {items.map((i) => (
                    <li key={i.id} className="pl-5 relative">
                      <span className={`absolute -left-[9px] top-2 size-4 rounded-full border-2 border-white ${i.type === "finding" ? "bg-rose" : "bg-ink"}`} />
                      <div className={`rounded-2xl border p-4 ${selected.has(i.id) ? "border-rose bg-rose/5" : "border-line"}`}>
                        <div className="flex items-start gap-3">
                          <input type="checkbox" className="accent-rose mt-1.5 size-4" checked={selected.has(i.id)} onChange={() => toggle(i.id)} aria-label={tx("Select", "ምረጥ")} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-ink/50">
                              <input type="date" value={i.event_date ?? ""} onChange={(e) => updateItem(i.id, { event_date: e.target.value })} className="rounded-md border border-line px-1.5 py-0.5" aria-label={tx("Event date", "የክስተቱ ቀን")} />
                              <span>{i.source}</span>
                              <span className="chip bg-lilac py-0">{i.type}</span>
                            </div>
                            <h3 className="mt-1.5 font-semibold">{i.title}</h3>
                            <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm text-ink/75 max-h-40 overflow-y-auto">{i.body}</pre>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-ink/40">
                              <span title={tx("SHA-256 at save time. Shows the item hasn't changed since. It does not prove legal authenticity.", "SHA-256 በተቀመጠበት ጊዜ")}>sha256 {i.sha256.slice(0, 12)}…</span>
                              <input defaultValue={i.incident} onBlur={(e) => updateItem(i.id, { incident: e.target.value })} className="rounded-md border border-line px-1.5 py-0.5 text-ink/70" aria-label={tx("Incident label", "የክስተት መለያ")} />
                              <button className="ml-auto text-rose font-semibold flex items-center gap-1" onClick={() => removeItem(i.id)}><Icon name="trash" className="size-3.5" />{tx("Delete", "አጥፋ")}</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ))
          )}

          {v.referrals.length > 0 && (
            <section className="card p-5">
              <h2 className="font-bold">{tx("Referral record", "የሪፈራል መዝገብ")}</h2>
              <ul className="mt-3 text-sm space-y-2">{v.referrals.map((r) => (
                <li key={r.id} className="rounded-xl bg-lilac p-3">{r.at.slice(0, 16).replace("T", " ")} · <b>{pickName(PLACES.find((p) => p.id === r.service))}</b> · {r.item_ids.length} {tx("items", "ንጥሎች")} · {tx("access until", "እስከ")} {r.expires.slice(0, 10)} · <span className="chip bg-amber/20 text-[#8a5800]">{tx("prepared, not sent (prototype)", "ተዘጋጀ፣ አልተላከም (ፕሮቶታይፕ)")}</span></li>
              ))}</ul>
            </section>
          )}
        </div>

        {/* STORAGE PANEL */}
        <aside className="space-y-4 lg:sticky lg:top-20">
          <div className="card p-5">
            <h2 className="font-bold flex items-center gap-2"><Icon name="shield" className="size-4" />{tx("Where this is stored", "የት እንደሚቀመጥ")}</h2>
            {v.mode === "session" ? (
              <>
                <p className="mt-2 text-sm text-ink/70">{tx("Session only: in this tab's memory. Quick exit or closing the tab erases it.", "ለዚህ ክፍለ ጊዜ ብቻ፦ በዚህ ትር ማህደረ ትውስታ። ፈጥኖ መውጣት ወይም ትሩን መዝጋት ያጠፋዋል።")}</p>
                {deviceExists ? (
                  <form className="mt-4 space-y-2" onSubmit={async (e) => { e.preventDefault(); const ok = await unlockDeviceVault(pass); setMsg(ok ? null : tx("Wrong passphrase.", "የተሳሳተ የይለፍ ሐረግ።")); setPass(""); }}>
                    <div className="text-sm font-semibold">{tx("Unlock saved vault on this device", "በዚህ መሣሪያ የተቀመጠውን ማስቀመጫ ክፈት")}</div>
                    <input type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} className="w-full rounded-xl border border-line px-3 h-11" placeholder={tx("Passphrase", "የይለፍ ሐረግ")} />
                    <button className="btn btn-dark w-full">{tx("Unlock", "ክፈት")}</button>
                  </form>
                ) : (
                  <form className="mt-4 space-y-2" onSubmit={async (e) => { e.preventDefault(); if (pass.length < 8) return setMsg(tx("Use at least 8 characters.", "ቢያንስ 8 ፊደላት ይጠቀሙ።")); if (pass !== pass2) return setMsg(tx("Passphrases don't match.", "አይመሳሰሉም።")); await enableDeviceVault(pass); setPass(""); setPass2(""); setMsg(null); }}>
                    <div className="text-sm font-semibold">{tx("Keep it on this device, encrypted", "በዚህ መሣሪያ ተመስጥሮ ያቆዩ")}</div>
                    <input type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} className="w-full rounded-xl border border-line px-3 h-11" placeholder={tx("New passphrase (8+ characters)", "አዲስ የይለፍ ሐረግ (8+)")} />
                    <input type="password" autoComplete="new-password" value={pass2} onChange={(e) => setPass2(e.target.value)} className="w-full rounded-xl border border-line px-3 h-11" placeholder={tx("Repeat passphrase", "ይድገሙ")} />
                    <button className="btn btn-dark w-full">{tx("Encrypt & keep", "አመስጥር እና አቆይ")}</button>
                    <p className="text-xs text-ink/55">{tx("AES-256-GCM, key derived from your passphrase (PBKDF2, 310k rounds). We can't recover a forgotten passphrase. Consider whether someone could see you using this device.", "የይለፍ ሐረግ ቢረሱ ማስመለስ አንችልም። ሌላ ሰው ይህን መሣሪያ ሲጠቀሙ ሊያይ ይችል እንደሆነ ያስቡ።")}</p>
                  </form>
                )}
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-ink/70">{tx("Encrypted on this device. Quick exit locks it. You'll need your passphrase to open it again.", "በዚህ መሣሪያ ተመስጥሯል። ፈጥኖ መውጣት ይቆልፈዋል።")}</p>
                <button className="btn btn-ghost w-full mt-3 text-sm" onClick={async () => { if (confirm(tx("Remove the encrypted copy from this device? Items stay in this session until you exit.", "የተመሰጠረውን ቅጂ ከዚህ መሣሪያ ላስወግድ?"))) await destroyDeviceVault(); }}>{tx("Stop keeping on this device", "በዚህ መሣሪያ ማቆየት አቁም")}</button>
              </>
            )}
            {msg && <p role="alert" className="mt-2 text-sm text-rose font-semibold">{msg}</p>}
          </div>
          <div className="card p-5 text-sm">
            <h3 className="font-bold">{tx("Honest limits", "ግልጽ ገደቦች")}</h3>
            <ul className="mt-2 space-y-1.5 text-ink/65 list-disc pl-4">
              <li>{tx("Exports and screenshots you make are copies outside the vault.", "የሚሰሩት ኤክስፖርትና ስክሪንሾት ከማስቀመጫው ውጭ ያሉ ቅጂዎች ናቸው።")}</li>
              <li>{tx("Checksums show an item hasn't changed since saving. They don't prove legal admissibility.", "ቼክሰም ንጥሉ ከተቀመጠ በኋላ እንዳልተቀየረ ያሳያል፤ ሕጋዊ ተቀባይነትን አያረጋግጥም።")}</li>
              <li>{tx("Prototype: the encryption design has not been independently audited.", "ፕሮቶታይፕ፦ የምስጠራ ንድፉ በገለልተኛ አካል አልተመረመረም።")}</li>
            </ul>
            {v.items.length > 0 && (confirmDelete ? (
              <div className="mt-3 flex gap-2"><button className="btn btn-primary min-h-9 text-sm" onClick={() => { clearAll(); setConfirmDelete(false); setSelected(new Set()); }}>{tx("Yes, delete all", "አዎ፣ ሁሉንም አጥፋ")}</button><button className="btn btn-ghost min-h-9 text-sm" onClick={() => setConfirmDelete(false)}>{tx("Cancel", "ሰርዝ")}</button></div>
            ) : <button className="mt-3 text-rose font-semibold flex items-center gap-1" onClick={() => setConfirmDelete(true)}><Icon name="trash" className="size-4" />{t("delete_all")}</button>)}
          </div>
        </aside>
      </div>

      {/* REFERRAL DIALOG */}
      {referral && (
        <div className="fixed inset-0 z-50 bg-ink/60 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="ref-title">
          <div className="card w-full max-w-lg p-6 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between"><h2 id="ref-title" className="font-extrabold text-xl">{t("refer")}</h2><button onClick={() => setReferral(null)} aria-label="Close"><Icon name="x" /></button></div>
            <span className="chip bg-amber/15 text-[#9a6200] mt-2">{tx("Prototype: nothing is sent", "ፕሮቶታይፕ፦ ምንም አይላክም")}</span>
            {referral.step === "form" && (
              <div className="mt-4 space-y-4">
                <label className="block text-sm font-semibold">{tx("Service", "አገልግሎት")}
                  <select className="mt-1 w-full rounded-xl border border-line h-11 px-3" value={referral.service} onChange={(e) => setReferral({ ...referral, service: e.target.value })}>
                    {services.map((s) => <option key={s.id} value={s.id}>{pick(s, "name")}</option>)}
                  </select></label>
                <label className="block text-sm font-semibold">{tx("What do you want help with?", "በምን እርዳታ ይፈልጋሉ?")}
                  <textarea className="mt-1 w-full rounded-xl border border-line p-3" rows={2} value={referral.purpose} onChange={(e) => setReferral({ ...referral, purpose: e.target.value })} placeholder={tx("e.g. legal advice about threats", "ለምሳሌ ስለ ዛቻ የሕግ ምክር")} /></label>
                <label className="block text-sm font-semibold">{tx("Access expires after", "መዳረሻው የሚያበቃው")}
                  <select className="mt-1 w-full rounded-xl border border-line h-11 px-3" value={referral.days} onChange={(e) => setReferral({ ...referral, days: +e.target.value })}>
                    {[1, 7, 30].map((d) => <option key={d} value={d}>{d} {tx("day(s)", "ቀን")}</option>)}
                  </select></label>
                <button className="btn btn-dark w-full" onClick={() => setReferral({ ...referral, step: "preview" })}>{tx("Preview exactly what would be shared", "የሚጋራውን በትክክል ቅድመ-ዕይታ")}</button>
              </div>
            )}
            {referral.step === "preview" && (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-xl bg-lilac p-3"><b>{tx("To", "ለ")}:</b> {pickName(PLACES.find((p) => p.id === referral.service))}<br /><b>{tx("Purpose", "ዓላማ")}:</b> {referral.purpose || "—"}<br /><b>{tx("Access until", "እስከ")}:</b> {new Date(Date.now() + referral.days * 864e5).toISOString().slice(0, 10)}</div>
                <div className="font-semibold">{tx("Only these items, nothing else from your vault:", "እነዚህ ንጥሎች ብቻ፤ ከማስቀመጫዎ ሌላ ምንም የለም፦")}</div>
                <ul className="space-y-1.5">{sel.map((i) => <li key={i.id} className="rounded-lg border border-line p-2">{i.title}</li>)}</ul>
                <p className="text-ink/60">{tx("Not shared: your name, phone, location, other vault items, or your analysis history.", "አይጋራም፦ ስምዎ፣ ስልክዎ፣ አካባቢዎ፣ ሌሎች ንጥሎች።")}</p>
                <div className="flex gap-2 pt-2">
                  <button className="btn btn-ghost" onClick={() => setReferral({ ...referral, step: "form" })}>{tx("Back", "ተመለስ")}</button>
                  <button className="btn btn-primary flex-1" onClick={() => { recordReferral({ service: referral.service, item_ids: sel.map((i) => i.id), purpose: referral.purpose, expires: new Date(Date.now() + referral.days * 864e5).toISOString() }); setReferral({ ...referral, step: "done" }); }}>{tx("I confirm", "አረጋግጣለሁ")}</button>
                </div>
              </div>
            )}
            {referral.step === "done" && (
              <div className="mt-4 text-sm space-y-3">
                <p>{tx("Your consent was recorded in your vault. In the production design, this package would be delivered through a verified partner channel with time-limited access and an access log you can see. This prototype does not send anything.", "ፈቃድዎ በማስቀመጫዎ ተመዝግቧል። በእውነተኛው ስርዓት ይህ ጥቅል በተረጋገጠ የአጋር መስመር በጊዜ የተገደበ መዳረሻ ይላካል። ይህ ፕሮቶታይፕ ምንም አይልክም።")}</p>
                <button className="btn btn-dark w-full" onClick={() => { setReferral(null); setSelected(new Set()); }}>{tx("Done", "ጨርሷል")}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
