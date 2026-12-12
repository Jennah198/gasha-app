"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { PLACES } from "@/data/places";
import { useI18n, usePick, useTx } from "@/lib/i18n";
import { addItem, addMedia, clearAll, destroyDeviceVault, enableDeviceVault, exportItems, getItems, hasDeviceVault, markReferral, MAX_MEDIA_BYTES, mediaBlob, recordReferral, referralStatus, removeItem, unlockDeviceVault, updateItem, useVault, type ReferralRecord, type ReferralStatus, type VaultItem } from "@/lib/vault";
import { exportDocx, exportPdf, exportReferralDocx, exportReferralPdf, referralFiles, type ReferralCover } from "@/lib/report";
import { Icon, PageGuide, PageHead, SecretInput } from "../ui";
import { DateInput, DualDate } from "../DateBits";
import { useNav } from "../nav";

export default function VaultView() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const pickName = (p?: { name_en: string }) => (p ? pick(p, "name") : "");
  const { go, intent } = useNav();
  const v = useVault();
  const [deviceExists, setDeviceExists] = useState(false);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState({ title: "", body: "", date: "", incident: "" });
  const [referral, setReferral] = useState<null | { service: string; purpose: string; days: number; until?: string; step: "form" | "preview" | "done"; rec?: ReferralRecord }>(null);
  const [shareFiles, setShareFiles] = useState<File[] | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [addOpen, setAddOpen] = useState(intent === "upload");
  const [exportOpen, setExportOpen] = useState(false);
  const [help, setHelp] = useState<null | "referral" | "export">(null);
  const addRef = useRef<HTMLDivElement>(null);

  useEffect(() => { void hasDeviceVault().then(setDeviceExists); }, [v.mode]);
  useEffect(() => { if (intent === "upload") setTimeout(() => addRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120); }, [intent]);

  const groups = useMemo(() => {
    const g = new Map<string, VaultItem[]>();
    [...v.items].sort((a, b) => (a.event_date ?? a.saved_at).localeCompare(b.event_date ?? b.saved_at)).forEach((i) => g.set(i.incident || tx("Unlabelled", "ያልተሰየመ"), [...(g.get(i.incident || tx("Unlabelled", "ያልተሰየመ")) ?? []), i]));
    return [...g.entries()];
  }, [v.items, tx]);

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const sel = v.items.filter((i) => selected.has(i.id));
  const services = PLACES.filter((p) => p.category !== "emergency");
  const kindLabel = (k: string) => ({ image: tx("Screenshot / photo", "ስክሪንሾት / ፎቶ"), audio: tx("Voice / audio", "ድምፅ"), video: tx("Video", "ቪዲዮ"), document: tx("Document", "ሰነድ") })[k] ?? k;
  const cover = (r: ReferralRecord): ReferralCover => ({ service: pickName(PLACES.find((p) => p.id === r.service)), purpose: r.purpose, consentAt: r.at, expires: r.expires });
  const statusLabel: Record<ReferralStatus, [string, string]> = {
    prepared: [tx("Prepared, not sent yet", "ተዘጋጀ፣ ገና አልተላከም"), "bg-amber/20 text-[#8a5800]"],
    shared: [tx("Sent by you", "በእርስዎ ተልኳል"), "bg-lilac-2 text-ink"],
    acknowledged: [tx("The service replied", "አገልግሎቱ መልስ ሰጥቷል"), "bg-[#11785d]/15 text-[#11785d]"],
    withdrawn: [tx("Consent withdrawn", "ፈቃድ ተነስቷል"), "bg-ink/10 text-ink/70"],
  };
  const withdraw = (r: ReferralRecord) => {
    if (confirm(tx("Withdraw your consent? Copies you already sent can't be recalled. You can ask the service to delete them.", "ፈቃድዎን ያነሳሉ? አስቀድመው የላኩትን ቅጂ መመለስ አይቻልም። አገልግሎቱ እንዲያጠፋው መጠየቅ ይችላሉ።"))) markReferral(r.id, "withdrawn");
  };
  const confirmReferral = (r: NonNullable<typeof referral>) => {
    const rec = recordReferral({ service: r.service, item_ids: sel.map((i) => i.id), purpose: r.purpose, expires: r.until ?? new Date().toISOString() });
    setReferral({ ...r, step: "done", rec });
    setShareMsg(null);
    setShareFiles(null);
    // Built now, so the Share tap can open the share sheet before the browser's tap permission expires.
    void referralFiles(cover(rec), getItems(rec.item_ids), lang).then(setShareFiles);
  };
  const share = async (rec: ReferralRecord) => {
    try {
      await navigator.share({ files: shareFiles! });
      markReferral(rec.id, "shared");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setShareMsg(tx("Sharing didn't start. Download the file instead.", "ማጋራቱ አልጀመረም። በምትኩ ፋይሉን ያውርዱ።"));
    }
  };
  const typeLabel = (k: string) => ({ finding: tx("Finding", "ግኝት"), note: tx("Note", "ማስታወሻ"), excerpt: tx("Excerpt", "ቅንጭብ"), link: tx("Link", "ሊንክ") })[k] ?? k;

  return (
    <>
      <PageHead tag="working" eyebrow={tx("Private · encrypted · yours", "የግል · የተመሰጠረ · የእርስዎ")} title={tx("My private vault", "የግል ማስቀመጫዬ")} sub={tx("Only what you choose to save. Nobody else, including us, can see it.", "እርስዎ የመረጡት ብቻ። እኛን ጨምሮ ማንም ሊያየው አይችልም።")}>
        <div className="mt-6 grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div>
            <div className="rounded-2xl border-2 border-rose bg-rose/10 p-4 md:p-5 flex items-start gap-3" role="note">
              <span className="size-10 shrink-0 rounded-xl bg-rose text-white grid place-items-center"><Icon name="lock" className="size-5" /></span>
              <div>
                <p className="font-extrabold text-lg">{tx("Your vault has its own second lock.", "ማስቀመጫዎ የራሱ ሁለተኛ መቆለፊያ አለው።")}</p>
                <p className="mt-1 font-semibold text-ink/80">{tx("Set a separate passphrase. Even if someone gets past the calculator, they can't open your saved evidence without it.", "የተለየ የይለፍ ሐረግ ያዘጋጁ። አንድ ሰው ካልኩሌተሩን ቢያልፍም፣ ያለ እሱ ያስቀመጡትን ማስረጃ መክፈት አይችልም።")}</p>
                <button className="mt-2 text-sm font-bold text-rose underline" onClick={() => document.getElementById("vault-lock")?.scrollIntoView({ behavior: "smooth", block: "center" })}>{tx("Set or use the vault lock", "የማስቀመጫ መቆለፊያውን ያዘጋጁ ወይም ይጠቀሙ")}</button>
              </div>
            </div>
            <PageGuide view="vault" className="" />
          </div>
          <div id="vault-lock" className="card p-5 scroll-mt-24 bg-white">
            <h2 className="font-bold flex items-center gap-2"><Icon name="shield" className="size-4" />{tx("Where this is stored", "የት እንደሚቀመጥ")}</h2>
            {v.mode === "session" ? (
              <>
                <p className="mt-2 text-sm text-ink/70">{tx("Session only: in this tab's memory. Quick exit or closing the tab erases it.", "ለዚህ ክፍለ ጊዜ ብቻ፦ በዚህ ትር ማህደረ ትውስታ። ፈጥኖ መውጣት ወይም ትሩን መዝጋት ያጠፋዋል።")}</p>
                {deviceExists ? (
                  <form className="mt-4 space-y-2" onSubmit={async (e) => { e.preventDefault(); const ok = await unlockDeviceVault(pass); setMsg(ok ? null : tx("Wrong passphrase.", "የተሳሳተ የይለፍ ሐረግ።")); setPass(""); }}>
                    <div className="text-sm font-semibold">{tx("Unlock saved vault on this device", "በዚህ መሣሪያ የተቀመጠውን ማስቀመጫ ክፈት")}</div>
                    <SecretInput value={pass} onChange={setPass} placeholder={tx("Passphrase", "የይለፍ ሐረግ")} />
                    <button className="btn btn-dark w-full">{tx("Unlock", "ክፈት")}</button>
                  </form>
                ) : (
                  <form className="mt-4 space-y-2" onSubmit={async (e) => { e.preventDefault(); if (pass.length < 8) return setMsg(tx("Use at least 8 characters.", "ቢያንስ 8 ፊደላት ይጠቀሙ።")); if (pass !== pass2) return setMsg(tx("Passphrases don't match.", "አይመሳሰሉም።")); await enableDeviceVault(pass); setPass(""); setPass2(""); setMsg(null); }}>
                    <div className="text-sm font-semibold">{tx("Keep it on this device, encrypted", "በዚህ መሣሪያ ተመስጥሮ ያቆዩ")}</div>
                    <SecretInput autoComplete="new-password" value={pass} onChange={setPass} placeholder={tx("New passphrase (8+ characters)", "አዲስ የይለፍ ሐረግ (8+)")} />
                    <SecretInput autoComplete="new-password" value={pass2} onChange={setPass2} placeholder={tx("Repeat passphrase", "ይድገሙ")} />
                    {pass2 && <p className={`text-xs font-semibold ${pass === pass2 ? "text-[#11785d]" : "text-rose"}`}>{pass === pass2 ? tx("✓ They match", "✓ ይመሳሰላሉ") : tx("They don't match yet", "ገና አይመሳሰሉም")}</p>}
                    <button className="btn btn-dark w-full">{tx("Encrypt & keep", "አመስጥር እና አቆይ")}</button>
                    <p className="text-xs text-ink/55">{tx("We can't recover a forgotten passphrase. Consider whether someone could see you using this device.", "የይለፍ ሐረግ ቢረሱ ማስመለስ አንችልም። ሌላ ሰው ይህን መሣሪያ ሲጠቀሙ ሊያይ ይችል እንደሆነ ያስቡ።")}</p>
                  </form>
                )}
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-ink/70">{tx("Encrypted on this device. Quick exit locks it.", "በዚህ መሣሪያ ተመስጥሯል። ፈጥኖ መውጣት ይቆልፈዋል።")}</p>
                <button className="btn btn-ghost w-full mt-3 text-sm" onClick={async () => { if (confirm(tx("Remove the encrypted copy from this device? Items stay in this session until you exit.", "የተመሰጠረውን ቅጂ ከዚህ መሣሪያ ላስወግድ?"))) await destroyDeviceVault(); }}>{tx("Stop keeping on this device", "በዚህ መሣሪያ ማቆየት አቁም")}</button>
              </>
            )}
            {msg && <p role="alert" className="mt-2 text-sm text-rose font-semibold">{msg}</p>}
          </div>
        </div>
      </PageHead>
      <div className="mx-auto max-w-6xl px-4 py-8 grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => setAddOpen(!addOpen)} aria-expanded={addOpen}><Icon name="upload" /> {tx("Add screenshots, voice, video or files", "ስክሪንሾት፣ ድምፅ፣ ቪዲዮ ወይም ፋይል ጨምር")}</button>
            <button className="btn btn-ghost" onClick={() => setNoteOpen(!noteOpen)}><Icon name="file" /> {t("add_note")}</button>
            <div className="relative">
              <button className="btn btn-ghost" disabled={!v.items.length} onClick={() => setExportOpen(!exportOpen)} aria-expanded={exportOpen}><Icon name="download" /> {t("export")}{sel.length ? ` (${sel.length})` : ""}</button>
              {exportOpen && (
                <div className="absolute z-20 mt-2 w-72 card p-2" role="menu">
                  {([
                    ["pdf", tx("PDF report", "PDF ሪፖርት"), tx("Readable, printable. Pick “Save as PDF” in the print window.", "ለማንበብና ለማተም። በሕትመት መስኮቱ “Save as PDF” ይምረጡ።")],
                    ["docx", tx("Word document (.docx)", "የWord ሰነድ (.docx)"), tx("Editable. Screenshots are included.", "ሊስተካከል የሚችል። ስክሪንሾቶች ይካተታሉ።")],
                    ["json", tx("Data file (.json)", "የዳታ ፋይል (.json)"), tx("For importing into other tools. Not for reading.", "ወደ ሌላ መሣሪያ ለማስገባት። ለንባብ አይደለም።")],
                  ] as const).map(([k, label, hint]) => (
                    <button key={k} role="menuitem" className="w-full text-left rounded-xl p-3 hover:bg-lilac" onClick={() => { setExportOpen(false); const items = sel.length ? sel : v.items; if (k === "pdf") void exportPdf(items, lang); else if (k === "docx") void exportDocx(items, lang); else exportItems(sel.length ? sel.map((i) => i.id) : undefined); }}>
                      <div className="font-semibold text-sm">{label}</div><div className="text-xs text-ink/55">{hint}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button className="btn btn-dark" disabled={!sel.length} onClick={() => setReferral({ service: services[0].id, purpose: "", days: 7, step: "form" })}><Icon name="arrow" /> {t("refer")}{sel.length ? ` (${sel.length})` : ""}</button>
            <span className="flex gap-3 text-sm items-center ml-1">
              <button className="underline text-rose font-semibold" onClick={() => setHelp(help === "export" ? null : "export")}>{tx("What is export?", "ኤክስፖርት ምንድነው?")}</button>
              <button className="underline text-rose font-semibold" onClick={() => setHelp(help === "referral" ? null : "referral")}>{tx("What is a referral?", "ሪፈራል ምንድነው?")}</button>
            </span>
          </div>
          {!sel.length && v.items.length > 0 && <p className="text-xs text-ink/55 -mt-2">{tx("Tick items to export or refer only those. Otherwise export includes everything.", "የተወሰኑትን ብቻ ለማውጣት ወይም ለመላክ ንጥሎችን ምልክት ያድርጉ። ምንም ካልተመረጠ ሁሉም ይወጣሉ።")}</p>}

          {help === "export" && (
            <div className="card p-5 bg-lilac border-lilac-2 text-[15px]">
              <h3 className="font-bold">{tx("Export: take a copy with you", "ኤክስፖርት፦ ቅጂ ይዘው ይሂዱ")}</h3>
              <p className="mt-1 text-ink/75">{tx("Export makes a copy of your saved items outside the app, to print or hand to a lawyer, police or one-stop centre yourself. The PDF and Word reports list each item by date (Ethiopian and Gregorian) with screenshots and a checksum.", "ኤክስፖርት የተቀመጡ ንጥሎችዎን ቅጂ ከመተግበሪያው ውጭ ያዘጋጃል፤ ለማተም ወይም ለጠበቃ፣ ለፖሊስ ወይም ለአንድ ማዕከል አገልግሎት በራስዎ ለመስጠት። PDF ሪፖርቱና የWord ሰነዱ እያንዳንዱን ንጥል በቀን ቅደም ተከተል በኢትዮጵያና በጎርጎሮሳዊ ቀን፣ ከስክሪንሾቶቹና ከቼክሰሙ ጋር ይዘረዝራሉ።")}</p>
              <p className="mt-2 text-sm text-ink/60">{tx("Careful: an exported file is no longer protected by the vault. Anyone with your phone or computer could open it.", "ጥንቃቄ፦ የወጣ ፋይል በማስቀመጫው አይጠበቅም። ስልክዎን ወይም ኮምፒውተርዎን የያዘ ማንኛውም ሰው ሊከፍተው ይችላል።")}</p>
            </div>
          )}
          {help === "referral" && (
            <div className="card p-5 bg-lilac border-lilac-2 text-[15px]">
              <h3 className="font-bold">{tx("Referral: share only what you choose, with one service", "ሪፈራል፦ የመረጡትን ብቻ ለአንድ አገልግሎት ማጋራት")}</h3>
              <p className="mt-1 text-ink/75">{tx("A referral asks one support service for help, with only the evidence you pick, not your whole vault. You choose the service, items, purpose and how long they can see it, and confirm a preview first.", "ሪፈራል ሙሉ ማስቀመጫዎን ሳይልኩ የድጋፍ አገልግሎትን እርዳታ የሚጠይቁበትና የመረጡትን ማስረጃ የሚሰጡበት መንገድ ነው። አገልግሎቱን፣ ንጥሎቹን፣ የሚፈልጉትን እርዳታና ለምን ያህል ጊዜ እንደሚያዩት እርስዎ ይመርጣሉ። መጀመሪያ ቅድመ-ዕይታ አይተው ያረጋግጣሉ።")}</p>
              <p className="mt-2 text-sm text-ink/60">{tx("Gasha does not send anything itself. You get a package and choose how to deliver it.", "ጋሻ ራሱ ምንም አይልክም። ጥቅል ያገኛሉ፤ እንዴት እንደሚያደርሱት እርስዎ ይመርጣሉ።")}</p>
            </div>
          )}

          {addOpen && <div ref={addRef}><MediaAdder onDone={() => setAddOpen(false)} /></div>}

          {noteOpen && (
            <form className="card p-5 grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (!note.body.trim()) return; await addItem({ type: "note", title: note.title || tx("Note", "ማስታወሻ"), body: note.body, event_date: note.date || null, incident: note.incident, source: tx("Written by me", "በእኔ የተጻፈ") }); setNote({ title: "", body: "", date: "", incident: "" }); setNoteOpen(false); }}>
              <div className="grid sm:grid-cols-2 gap-3">
                <input className="rounded-xl border border-line px-3 h-11" placeholder={tx("Title", "ርዕስ")} value={note.title} onChange={(e) => setNote({ ...note, title: e.target.value })} />
                <input className="rounded-xl border border-line px-3 h-11" placeholder={tx("Incident label", "የክስተት መለያ")} value={note.incident} onChange={(e) => setNote({ ...note, incident: e.target.value })} />
              </div>
              <div className="text-sm font-semibold">{tx("Date it happened", "የሆነበት ቀን")}</div>
              <DateInput value={note.date} onChange={(d) => setNote({ ...note, date: d })} label={tx("Date it happened", "የሆነበት ቀን")} />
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
              <section key={incident} className="card p-5" data-private>
                <h2 className="font-bold flex items-center gap-2"><Icon name="clock" className="size-4 text-rose" />{incident} <span className="text-ink/40 font-normal text-sm">· {items.length}</span></h2>
                <ol className="mt-4 relative border-l-2 border-lilac-2 ml-2 space-y-4">
                  {items.map((i) => (
                    <li key={i.id} className="pl-5 relative">
                      <span className={`absolute -left-[9px] top-2 size-4 rounded-full border-2 border-white ${i.type === "finding" ? "bg-rose" : i.type === "media" ? "bg-blush-2" : "bg-ink"}`} />
                      <div className={`rounded-2xl border p-4 ${selected.has(i.id) ? "border-rose bg-rose/5" : "border-line"}`}>
                        <div className="flex items-start gap-3">
                          <input type="checkbox" className="accent-rose mt-1.5 size-4" checked={selected.has(i.id)} onChange={() => toggle(i.id)} aria-label={tx("Select", "ምረጥ")} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-ink/50">
                              <DateInput compact value={i.event_date ?? ""} onChange={(d) => updateItem(i.id, { event_date: d })} label={tx("Event date", "የክስተቱ ቀን")} />
                              {i.source && <span>{i.source}</span>}
                              <span className="chip bg-lilac py-0">{i.media ? kindLabel(i.media.kind) : typeLabel(i.type)}</span>
                            </div>
                            {i.event_date && <DualDate iso={i.event_date} className="block mt-1 text-xs text-ink/55" />}
                            <h3 className="mt-1.5 font-semibold">{i.title}</h3>
                            {i.media && <MediaPreview item={i} />}
                            {i.body && <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm text-ink/75 max-h-40 overflow-y-auto">{i.body}</pre>}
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
              <ul className="mt-3 text-sm space-y-2">{v.referrals.map((r) => {
                const st = referralStatus(r);
                return (
                  <li key={r.id} className="rounded-xl bg-lilac p-3">
                    <div><b>{pickName(PLACES.find((p) => p.id === r.service))}</b> · {r.item_ids.length} {tx("items", "ንጥሎች")} · {tx("delete after", "ከዚህ በኋላ ይጥፋ")} <DualDate iso={r.expires} /> · <span className={`chip ${statusLabel[st][1]}`}>{statusLabel[st][0]}</span></div>
                    <ol className="mt-1 text-xs text-ink/60">{r.events.map((e) => <li key={e.at + e.status}><DualDate iso={e.at} /> · {e.status === "prepared" ? tx("Consent given", "ፈቃድ ተሰጥቷል") : statusLabel[e.status][0]}</li>)}</ol>
                    {st === "withdrawn" ? (
                      <p className="mt-1 text-xs text-ink/60">{tx("Copies already sent can't be recalled. You can ask the service to delete them.", "የተላኩ ቅጂዎችን መመለስ አይቻልም። አገልግሎቱ እንዲያጠፋቸው መጠየቅ ይችላሉ።")}</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-rose">
                        {st === "prepared" && <button className="underline" onClick={() => markReferral(r.id, "shared")}>{tx("I sent it", "ልኬዋለሁ")}</button>}
                        {st === "shared" && <button className="underline" onClick={() => markReferral(r.id, "acknowledged")}>{tx("The service replied", "አገልግሎቱ መልስ ሰጥቷል")}</button>}
                        <button className="underline" onClick={() => withdraw(r)}>{tx("I withdrew consent", "ፈቃዴን አንስቻለሁ")}</button>
                      </div>
                    )}
                  </li>
                );
              })}</ul>
            </section>
          )}
        </div>

        {/* STORAGE PANEL */}
        <aside className="space-y-4 lg:sticky lg:top-20">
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
            <p className="mt-2 text-sm text-ink/60">{tx("Gasha does not send anything itself. You choose how to deliver it.", "ጋሻ ራሱ ምንም አይልክም። እንዴት እንደሚያደርሱት እርስዎ ይመርጣሉ።")}</p>
            {referral.step === "form" && (
              <div className="mt-4 space-y-4">
                <label className="block text-sm font-semibold">{tx("Service", "አገልግሎት")}
                  <select className="mt-1 w-full rounded-xl border border-line h-11 px-3" value={referral.service} onChange={(e) => setReferral({ ...referral, service: e.target.value })}>
                    {services.map((s) => <option key={s.id} value={s.id}>{pick(s, "name")}</option>)}
                  </select></label>
                <label className="block text-sm font-semibold">{tx("What do you want help with?", "በምን እርዳታ ይፈልጋሉ?")}
                  <textarea className="mt-1 w-full rounded-xl border border-line p-3" rows={2} value={referral.purpose} onChange={(e) => setReferral({ ...referral, purpose: e.target.value })} placeholder={tx("e.g. legal advice about threats", "ለምሳሌ ስለ ዛቻ የሕግ ምክር")} /></label>
                <label className="block text-sm font-semibold">{tx("Ask them to delete it after", "ከዚህ ጊዜ በኋላ እንዲያጠፉት ይጠየቃሉ")}
                  <select className="mt-1 w-full rounded-xl border border-line h-11 px-3" value={referral.days} onChange={(e) => setReferral({ ...referral, days: +e.target.value })}>
                    {[1, 7, 30].map((d) => <option key={d} value={d}>{d} {tx("day(s)", "ቀን")}</option>)}
                  </select></label>
                <button className="btn btn-dark w-full" onClick={() => setReferral({ ...referral, until: new Date(Date.now() + referral.days * 864e5).toISOString(), step: "preview" })}>{tx("Preview exactly what would be shared", "የሚጋራውን በትክክል ቅድመ-ዕይታ")}</button>
              </div>
            )}
            {referral.step === "preview" && (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-xl bg-lilac p-3"><b>{tx("To", "ለ")}:</b> {pickName(PLACES.find((p) => p.id === referral.service))}<br /><b>{tx("Purpose", "ዓላማ")}:</b> {referral.purpose || "—"}<br /><b>{tx("Please delete after", "ከዚህ ቀን በኋላ ይጥፋ")}:</b> <DualDate iso={referral.until} /></div>
                <div className="font-semibold">{tx("Only these items, nothing else from your vault:", "እነዚህ ንጥሎች ብቻ፤ ከማስቀመጫዎ ሌላ ምንም የለም፦")}</div>
                <ul className="space-y-1.5">{sel.map((i) => <li key={i.id} className="rounded-lg border border-line p-2">{i.title}</li>)}</ul>
                <p className="text-ink/60">{tx("Not shared: your name, phone, location, other vault items, or your analysis history.", "አይጋራም፦ ስምዎ፣ ስልክዎ፣ አካባቢዎ፣ ሌሎች ንጥሎች።")}</p>
                <div className="flex gap-2 pt-2">
                  <button className="btn btn-ghost" onClick={() => setReferral({ ...referral, step: "form" })}>{tx("Back", "ተመለስ")}</button>
                  <button className="btn btn-primary flex-1" onClick={() => confirmReferral(referral)}>{tx("I confirm", "አረጋግጣለሁ")}</button>
                </div>
              </div>
            )}
            {referral.step === "done" && referral.rec && (() => {
              const rec = referral.rec;
              const place = PLACES.find((p) => p.id === rec.service);
              const items = getItems(rec.item_ids);
              const canShareFiles = !!navigator.canShare?.({ files: [new File(["x"], "x.txt", { type: "text/plain" })] });
              const sent = referralStatus(v.referrals.find((r) => r.id === rec.id) ?? rec) !== "prepared";
              return (
                <div className="mt-4 text-sm space-y-3">
                  <p>{tx("Your package is ready: a cover sheet with your consent and a checksum for each item, then the items.", "ጥቅልዎ ዝግጁ ነው፦ ፈቃድዎንና የእያንዳንዱን ንጥል ቼክሰም የያዘ የሽፋን ገጽ፣ ከዚያም ንጥሎቹ።")}</p>
                  {canShareFiles && <button className="btn btn-primary w-full" disabled={!shareFiles} onClick={() => void share(rec)}><Icon name="arrow" /> {shareFiles ? tx("Share (WhatsApp, Telegram, email…)", "አጋራ (ዋትስአፕ፣ ቴሌግራም፣ ኢሜይል…)") : tx("Preparing…", "እየተዘጋጀ…")}</button>}
                  <div className="grid grid-cols-2 gap-2">
                    <button className="btn btn-ghost" onClick={() => void exportReferralPdf(cover(rec), items, lang)}><Icon name="download" /> PDF</button>
                    <button className="btn btn-ghost" onClick={() => void exportReferralDocx(cover(rec), items, lang)}><Icon name="download" /> Word</button>
                  </div>
                  {place?.phone && <a className="btn btn-ghost w-full" href={`tel:${place.phone}`}>{tx("Call the service first", "መጀመሪያ ለአገልግሎቱ ይደውሉ")} · {place.phone}</a>}
                  <button className="btn btn-ghost w-full" onClick={() => go("support", `place:${rec.service}`)}><Icon name="pin" /> {tx("Show directions and details", "አቅጣጫና ዝርዝር አሳይ")}</button>
                  <p className="text-ink/60">{tx("Directory listings are not yet verified by phone. Call first to check the service can help.", "የማውጫው ዝርዝሮች ገና በስልክ አልተረጋገጡም። አገልግሎቱ ሊረዳ እንደሚችል መጀመሪያ ደውለው ያረጋግጡ።")}</p>
                  {shareMsg && <p role="alert" className="text-rose font-semibold">{shareMsg}</p>}
                  {sent ? <p className="font-semibold text-[#11785d]">✓ {tx("Marked as sent", "እንደተላከ ተመዝግቧል")}</p> : <button className="btn btn-ghost w-full" onClick={() => markReferral(rec.id, "shared")}>{tx("I sent it", "ልኬዋለሁ")}</button>}
                  <button className="btn btn-dark w-full" onClick={() => { setReferral(null); setSelected(new Set()); }}>{tx("Done", "ጨርሷል")}</button>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </>
  );
}

function MediaPreview({ item }: { item: VaultItem }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const b = mediaBlob(item.id);
    if (!b) return;
    const u = URL.createObjectURL(b);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [item.id]);
  if (!url || !item.media) return null;
  const m = item.media;
  return (
    <div className="mt-2">
      {m.kind === "image" && <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={item.title} className="max-h-64 rounded-xl border border-line" /></a>}
      {m.kind === "audio" && <audio controls src={url} className="w-full max-w-md" />}
      {m.kind === "video" && <video controls src={url} className="max-h-72 rounded-xl border border-line" />}
      {m.kind === "document" && <a href={url} download={m.name} className="chip border border-line"><Icon name="file" className="size-3.5" />{m.name}</a>}
      <div className="mt-1 text-[11px] text-ink/45">{m.name} · {m.size > 1048576 ? `${(m.size / 1048576).toFixed(1)} MB` : `${Math.ceil(m.size / 1024)} KB`}</div>
    </div>
  );
}

function MediaAdder({ onDone }: { onDone: () => void }) {
  const tx = useTx();
  const input = useRef<HTMLInputElement>(null);
  const [incident, setIncident] = useState("");
  const [date, setDate] = useState("");
  const [desc, setDesc] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [secs, setSecs] = useState(0);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => {
    if (!rec) return;
    const t0 = Date.now();
    const h = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(h);
  }, [rec]);

  const save = async (files: (Blob & { name?: string })[]) => {
    setMsg(null);
    let n = 0;
    for (const f of files) {
      if (f.size > MAX_MEDIA_BYTES) { setMsg(tx("A file is larger than 25 MB and was skipped.", "ከ25 MB በላይ የሆነ ፋይል ታልፏል።")); continue; }
      await addMedia(f, { incident, event_date: date || null, body: desc, source: tx("Added by me", "በእኔ የተጨመረ") });
      n++;
    }
    if (n) { setMsg(`✓ ${tx("Saved to your vault", "ወደ ማስቀመጫዎ ተቀምጧል")}: ${n}`); setDesc(""); }
  };

  const record = async () => {
    if (rec) { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      chunks.current = [];
      r.ondataavailable = (e) => chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: r.mimeType || "audio/webm" });
        const ext = (r.mimeType || "audio/webm").includes("mp4") ? "m4a" : "webm";
        void save([Object.assign(blob, { name: `voice-note-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.${ext}` })]);
        setRec(null); setSecs(0);
      };
      r.start();
      setRec(r);
    } catch {
      setMsg(tx("Microphone not available or permission was not given.", "ማይክሮፎን አልተገኘም ወይም ፈቃድ አልተሰጠም።"));
    }
  };

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-lg">{tx("Add evidence", "ማስረጃ ጨምር")}</h2>
          <p className="text-sm text-ink/60">{tx("Screenshots, voice messages, videos or documents. Up to 25 MB each. Stays in this browser.", "ስክሪንሾቶች፣ የድምፅ መልዕክቶች፣ ቪዲዮዎች ወይም ሰነዶች። እያንዳንዳቸው እስከ 25 MB። በዚህ ብራውዘር ውስጥ ብቻ ይቆያሉ።")}</p>
        </div>
        <button onClick={onDone} aria-label={tx("Close", "ዝጋ")}><Icon name="x" /></button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <input className="rounded-xl border border-line px-3 h-11" placeholder={tx("Incident label (optional)", "የክስተት መለያ (አማራጭ)")} value={incident} onChange={(e) => setIncident(e.target.value)} />
        <input className="rounded-xl border border-line px-3 h-11" placeholder={tx("Short description (optional)", "አጭር መግለጫ (አማራጭ)")} value={desc} onChange={(e) => setDesc(e.target.value)} />
      </div>
      <div>
        <div className="text-sm font-semibold mb-1.5">{tx("Date it happened (optional)", "የሆነበት ቀን (አማራጭ)")}</div>
        <DateInput value={date} onChange={setDate} label={tx("Date it happened", "የሆነበት ቀን")} />
      </div>
      <input ref={input} type="file" multiple className="sr-only" accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.txt,.json,.zip" onChange={(e) => { void save([...(e.target.files ?? [])]); e.target.value = ""; }} />
      <div className="grid sm:grid-cols-2 gap-3">
        <button className="rounded-2xl border-2 border-dashed border-blush-2 bg-lilac p-5 text-left hover:border-rose transition" onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void save([...e.dataTransfer.files]); }}>
          <div className="flex gap-2 text-rose"><Icon name="image" /><Icon name="video" /><Icon name="file" /></div>
          <div className="mt-2 font-bold">{tx("Choose files", "ፋይሎችን ይምረጡ")}</div>
          <div className="text-xs text-ink/55">{tx("or drop them here", "ወይም እዚህ ይጣሉ")}</div>
        </button>
        <button className={`rounded-2xl border-2 p-5 text-left transition ${rec ? "border-rose bg-rose text-white" : "border-line hover:border-rose"}`} onClick={() => void record()} aria-pressed={!!rec}>
          <Icon name="mic" className={rec ? "size-6 animate-pulse" : "size-6 text-rose"} />
          <div className="mt-2 font-bold">{rec ? `${tx("Recording… tap to stop & save", "እየቀዳ… ለማቆምና ለማስቀመጥ ይንኩ")} · ${secs}s` : tx("Record a voice note", "የድምፅ ማስታወሻ ይቅዱ")}</div>
          <div className={`text-xs ${rec ? "text-white/80" : "text-ink/55"}`}>{tx("Describe what happened in your own words.", "የሆነውን በራስዎ ቃል ይግለጹ።")}</div>
        </button>
      </div>
      {msg && <p role="status" className="text-sm font-semibold text-[#11785d]">{msg}</p>}
      <p className="text-xs text-ink/50">{tx("To keep files after you close the tab, turn on “Keep it on this device, encrypted”.", "ትሩን ከዘጉ በኋላም እንዲቆዩ “በዚህ መሣሪያ ተመስጥሮ ያቆዩ”ን ያብሩ።")}</p>
    </div>
  );
}
