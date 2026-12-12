"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { findPii, MENTION, redactPii, type HoldReason, type PiiHit, type PiiKind, type PublicPost, type Topic } from "@/lib/community/moderation";
import { authHeaders } from "@/lib/account";
import { FALLBACK, useI18n, useTx } from "@/lib/i18n";
import { detectLang } from "@/lib/langdetect";
import { translate } from "@/lib/translate-client";
import { useNav } from "../nav";
import { Icon, PageHead } from "../ui";

const COLORS = ["#b8325e", "#7c6cff", "#11785d", "#b26a00", "#1f1a2e", "#0e7aa8", "#a23bb5"];
const colorOf = (s: string) => COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const ago = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? "•" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`; };


const LANG_NAME: Record<string, { en: string; am: string; om: string }> = {
  am: { en: "Amharic", am: "አማርኛ", om: "Afaan Amaaraa" },
  om: { en: "Afaan Oromo", am: "ኦሮምኛ", om: "Afaan Oromoo" },
  en: { en: "English", am: "እንግሊዝኛ", om: "Afaan Ingiliffaa" },
};

/** Highlights @mentions. */
function Mentions({ text }: { text: string }) {
  const parts = text.split(new RegExp(`(${MENTION.source})`, "u"));
  return <>{parts.map((p, i) => (p.startsWith("@") && i % 3 === 1 ? <span key={i} className="font-medium text-rose">{p}</span> : i % 3 === 2 ? null : p))}</>;
}

/** Shows a post in the reader's language: translated automatically, with the original one tap away. */
function PostText({ text, className }: { text: string; className: string }) {
  const { lang } = useI18n();
  const tx = useTx();
  const from = useMemo(() => detectLang(text), [text]);
  const [out, setOut] = useState<{ text: string | null; provider: string } | null>(null);
  const [orig, setOrig] = useState(false);
  const needs = from !== lang;
  useEffect(() => {
    if (!needs) return;
    let live = true;
    void translate(text, lang).then((r) => { if (live) setOut(r); });
    return () => { live = false; };
  }, [text, lang, needs]);
  if (!needs) return <p className={className}><Mentions text={text} /></p>;
  const shown = !orig && out?.text ? out.text : text;
  return (
    <div>
      <p className={className} lang={!orig && out?.text ? lang : from}><Mentions text={shown} /></p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink/50">
        <Icon name="translate" className="size-3.5" />
        {out === null ? tx("Translating…", "እየተረጎመ…") : !out.text ? tx("Translation unavailable right now", "ትርጉም አሁን አይገኝም") : orig ? { en: `Original (${LANG_NAME[from].en})`, am: `ዋናው (${LANG_NAME[from].am})`, om: `Isa jalqabaa (${LANG_NAME[from].om})` }[FALLBACK[lang]] : { en: `Translated from ${LANG_NAME[from].en} (automatic, may be imperfect)`, am: `ከ${LANG_NAME[from].am} የተተረጎመ (አውቶማቲክ፣ ፍጹም ላይሆን ይችላል)`, om: `${LANG_NAME[from].om} irraa kan hiikame (ofumaan, guutuu dhiisuu danda'a)` }[FALLBACK[lang]]}
        {out?.text && <button className="font-semibold text-rose underline" onClick={() => setOrig(!orig)}>{orig ? tx("Show translation", "ትርጉሙን አሳይ") : tx("Show original", "ዋናውን አሳይ")}</button>}
      </div>
    </div>
  );
}

type Pro = { handle: string; name: string; role: string };
type Note = { id: string; type: "mention" | "reply" | "warning" | "held"; post?: string; from?: string; text: string; at: number; read?: boolean };
const api = (url: string, body?: object, method = "POST") =>
  fetch(url, body || method !== "POST" ? { method: body ? method : "GET", headers: { "content-type": "application/json", ...authHeaders() }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" } : { headers: authHeaders(), cache: "no-store" });

export default function Community() {
  const tx = useTx();
  const { go } = useNav();
  const TOPIC_LABEL: Record<Topic | "all", string> = {
    all: tx("All", "ሁሉም"), account: tx("Account safety", "የአካውንት ደህንነት"), evidence: tx("Evidence", "ማስረጃ"),
    support: tx("Support & feelings", "ድጋፍና ስሜት"), legal: tx("Legal questions", "የሕግ ጥያቄዎች"),
    workplace: tx("Workplace & school", "ሥራ ቦታና ትምህርት ቤት"), expert: tx("From professionals", "ከባለሙያዎች"),
  };
  const PII_LABEL: Record<PiiKind, string> = {
    phone: tx("phone number", "ስልክ ቁጥር"), email: tx("email", "ኢሜይል"), handle: tx("username / handle", "የተጠቃሚ ስም"), link: tx("link", "ሊንክ"),
    place: tx("neighbourhood / location", "ሰፈር / ቦታ"), institution: tx("school / workplace / institution", "ትምህርት ቤት / ሥራ ቦታ"), name: tx("a person's name", "የሰው ስም"),
  };

  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [pros, setPros] = useState<Pro[]>([]);
  const [fresh, setFresh] = useState<PublicPost[] | null>(null);
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [supported, setSupported] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const [inboxOpen, setInboxOpen] = useState(false);
  const known = useRef<Set<string>>(new Set());

  const load = useCallback(async (silent = false) => {
    try {
      const r = await api(`/api/community?topic=${topic}`, undefined, "GET");
      const d = await r.json();
      setOffline(false); setPros(d.pros ?? []);
      if (silent && known.current.size) {
        const added = (d.posts as PublicPost[]).filter((p) => !known.current.has(p.id));
        if (added.length) { setFresh(d.posts); return; }
        setPosts(d.posts);
      } else { setPosts(d.posts); setFresh(null); }
      known.current = new Set((d.posts as PublicPost[]).map((p) => p.id));
    } catch { setOffline(true); }
    setLoading(false);
  }, [topic]);
  const loadInbox = useCallback(async () => {
    const r = await api("/api/community/inbox", undefined, "GET").catch(() => null);
    if (r?.ok) { const d = await r.json(); setNotes(d.notes); setMe(d.alias); }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setLoading(true); void load(); }, [load]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadInbox();
    const t = setInterval(() => { if (document.visibilityState === "visible") { void load(true); void loadInbox(); } }, 15_000);
    return () => clearInterval(t);
  }, [load, loadInbox]);

  // Everyone who can be @mentioned right now: professionals and the aliases in the feed.
  const handles = useMemo(() => {
    const h = new Map<string, string>();
    for (const p of pros) h.set(p.handle, p.name);
    for (const p of posts) if (!p.expert && p.alias !== me) h.set(p.alias, p.alias);
    return h;
  }, [pros, posts, me]);

  async function support(p: PublicPost) {
    const on = !supported.has(p.id);
    setSupported((s) => { const n = new Set(s); if (on) n.add(p.id); else n.delete(p.id); return n; });
    setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, support: x.support + (on ? 1 : -1) } : x)));
    await api(`/api/community/${p.id}/action`, { action: on ? "support" : "unsupport" });
  }
  async function report(p: PublicPost, reason: string) {
    const d = await (await api(`/api/community/${p.id}/action`, { action: "report", reason })).json();
    if (d.hidden) setPosts((ps) => ps.filter((x) => x.id !== p.id));
  }
  async function remove(id: string) {
    if (!confirm(tx("Delete your post?", "ልጥፍዎን ላጥፋ?"))) return false;
    await api(`/api/community/${id}`, undefined, "DELETE");
    setPosts((ps) => ps.filter((p) => p.id !== id));
    return true;
  }
  const unread = notes.filter((n) => !n.read).length;
  const openInbox = async () => { setInboxOpen(!inboxOpen); if (unread) { setNotes((ns) => ns.map((n) => ({ ...n, read: true }))); await api("/api/community/inbox", {}); } };

  return (
    <>
      <PageHead title={tx("Community", "ማኅበረሰብ")}>
        <div className="mt-4 flex items-center gap-3 text-sm">
          {me && <span className="text-ink/55">{tx("You are", "እርስዎ")} <b className="text-ink">{me}</b></span>}
          <button onClick={openInbox} aria-expanded={inboxOpen} className="ms-auto relative h-10 px-3 rounded-[10px] border border-line-2 bg-white flex items-center gap-2 font-medium">
            <Icon name="bell" className="size-[18px]" />{tx("Notifications", "ማሳወቂያዎች")}
            {unread > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose text-white text-xs leading-5 tabular-nums text-center">{unread}</span>}
          </button>
        </div>
        {inboxOpen && (
          <ul className="mt-3 card divide-y divide-line max-w-xl">
            {notes.length === 0 && <li className="p-4 text-sm text-ink/55">{tx("Nothing yet.", "እስካሁን ምንም የለም።")}</li>}
            {notes.map((n) => (
              <li key={n.id}>
                <button className="w-full p-4 text-start flex gap-3 hover:bg-raised" onClick={() => { if (n.post) { setOpen(n.post); setInboxOpen(false); setTimeout(() => document.getElementById(`post-${n.post}`)?.scrollIntoView({ behavior: "smooth" }), 50); } }}>
                  <Icon name={n.type === "warning" || n.type === "held" ? "alert" : n.type === "mention" ? "at" : "chat"} className={`size-5 shrink-0 mt-0.5 ${n.type === "warning" ? "text-rose" : "text-ink/45"}`} />
                  <span className="min-w-0 text-sm">
                    <span className="block font-medium">{n.type === "mention" ? `${n.from} ${tx("mentioned you", "ጠቀሰዎት")}` : n.type === "reply" ? `${n.from} ${tx("replied to your post", "ለልጥፍዎ ምላሽ ሰጠ")}` : n.type === "held" ? tx("Your message is waiting for review", "መልዕክትዎ ግምገማ እየጠበቀ ነው") : tx("Message from a moderator", "ከተቆጣጣሪ የተላከ መልዕክት")}</span>
                    <span className="block text-ink/60 truncate">{n.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PageHead>
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
        {crisis && (
          <div className="rounded-2xl bg-rose text-white p-5" role="alert">
            <div className="font-semibold flex items-center gap-2"><Icon name="alert" />{tx("You don't have to carry this alone.", "ይህን ብቻዎን መሸከም የለብዎትም።")}</div>
            <p className="mt-1 text-white/90 text-sm">{tx("If you might act on thoughts of hurting yourself, or you are in danger, please reach out now, if it is safe: Police 991 · Ambulance (Addis) 907.", "ራስዎን የመጉዳት ሐሳብ ካለዎት ወይም አደጋ ላይ ከሆኑ፣ ደህንነቱ የተጠበቀ ከሆነ አሁኑኑ ይደውሉ፦ ፖሊስ 991 · አምቡላንስ (አ.አ) 907።")}</p>
            <div className="mt-3 flex gap-2"><button className="btn bg-white text-ink min-h-10 text-sm" onClick={() => go("support")}>{tx("Find help", "እርዳታ ፈልግ")}</button><button className="btn border border-white/50 min-h-10 text-sm" onClick={() => setCrisis(false)}>{tx("Close", "ዝጋ")}</button></div>
          </div>
        )}

        <Composer topicLabels={TOPIC_LABEL} piiLabels={PII_LABEL} handles={handles} defaultTopic={topic === "all" || topic === "expert" ? "support" : topic}
          onPosted={(post, isCrisis) => { if (isCrisis) setCrisis(true); setPosts((ps) => [post, ...ps]); known.current.add(post.id); void loadInbox(); }} />

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="tablist">
          {(["all", "account", "evidence", "support", "legal", "workplace", "expert"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={topic === t} onClick={() => setTopic(t)} className={`shrink-0 rounded-full px-4 h-10 text-sm font-medium border ${topic === t ? "bg-ink text-white border-ink" : "border-line bg-white"}`}>{TOPIC_LABEL[t]}</button>
          ))}
        </div>

        {fresh && (
          <button className="w-full rounded-full bg-ink text-white py-2.5 text-sm font-medium" onClick={() => { setPosts(fresh); known.current = new Set(fresh.map((p) => p.id)); setFresh(null); }}>
            {tx("New posts. Tap to show.", "አዳዲስ ልጥፎች። ለማየት ይንኩ።")}
          </button>
        )}
        {offline && <div className="rounded-xl bg-amber/10 border border-amber/40 p-3 text-sm">{tx("Can't reach the community right now. Check your connection.", "አሁን ማኅበረሰቡን ማግኘት አልተቻለም።")}</div>}
        {loading && <div className="card p-8 text-center text-ink/50">…</div>}
        {!loading && posts.length === 0 && <div className="card p-8 text-center text-ink/60">{tx("No posts in this topic yet. You could be the first.", "በዚህ ርዕስ እስካሁን ልጥፍ የለም።")}</div>}

        {posts.map((p) => (
          <PostCard key={p.id} p={p} topicLabel={TOPIC_LABEL[p.topic]} supported={supported.has(p.id)} open={open === p.id}
            onToggle={() => setOpen(open === p.id ? null : p.id)} onSupport={() => support(p)} onReport={(r) => report(p, r)} onDelete={() => remove(p.id)}
            piiLabels={PII_LABEL} handles={handles}
            onReplied={(reply, isCrisis) => { if (isCrisis) setCrisis(true); if (reply.status === "published") setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, replies: x.replies + 1 } : x))); }}
            onDeleteReply={remove} />
        ))}

        <p className="pt-4 text-xs leading-5 text-ink/45">{tx("No real names, phone numbers, places, schools or workplaces. Never accuse a specific person. Be kind. Every message is checked before it appears.", "እውነተኛ ስም፣ ስልክ፣ ቦታ፣ ትምህርት ቤት ወይም ሥራ ቦታ አይጠቀሱ። አንድን ሰው በይፋ አይክሰሱ። ደግ ይሁኑ። እያንዳንዱ መልዕክት ከመታየቱ በፊት ይፈተሻል።")}</p>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ composer
function useComposer(piiLabels: Record<PiiKind, string>, handles: Map<string, string>) {
  const [text, setText] = useState("");
  const allowed = useMemo(() => [...handles.keys()], [handles]);
  const hits = useMemo(() => findPii(text, allowed), [text, allowed]);
  const [serverHits, setServerHits] = useState<PiiHit[] | null>(null);
  const all = serverHits?.length ? serverHits : hits;
  const chips = all.map((h, i) => <li key={i} className="chip bg-white border border-amber/40">{piiLabels[h.kind]}: “{h.match}”</li>);
  return { text, setText: (t: string) => { setText(t); setServerHits(null); }, hits: all, chips, setServerHits };
}

/** Typing @ suggests people to mention. */
function MentionMenu({ text, handles, onPick }: { text: string; handles: Map<string, string>; onPick: (t: string) => void }) {
  const m = /@([\p{L}\p{N}_]*)$/u.exec(text);
  if (!m) return null;
  const q = m[1].toLowerCase();
  const list = [...handles.entries()].filter(([h, n]) => h.toLowerCase().includes(q) || n.toLowerCase().includes(q)).slice(0, 6);
  if (!list.length) return null;
  return (
    <ul className="absolute z-10 left-0 right-0 top-full mt-1 card py-1 shadow-lg" role="listbox">
      {list.map(([h, n]) => (
        <li key={h}><button type="button" role="option" aria-selected={false} className="w-full px-3 h-10 text-start text-sm flex items-center gap-2 hover:bg-raised" onClick={() => onPick(text.slice(0, m.index) + `@${h} `)}>
          <Icon name={h === n ? "user" : "check"} className="size-4 text-ink/45" />{n}{h !== n && <span className="text-ink/45">@{h}</span>}
        </button></li>
      ))}
    </ul>
  );
}

function Highlighted({ text, hits }: { text: string; hits: PiiHit[] }) {
  const parts: React.ReactNode[] = [];
  let i = 0;
  hits.forEach((h, k) => { if (h.start >= i) { parts.push(text.slice(i, h.start)); parts.push(<mark key={k} className="bg-amber/40 rounded px-0.5">{text.slice(h.start, h.end)}</mark>); i = h.end; } });
  parts.push(text.slice(i));
  return <>{parts}</>;
}

/** Sensitive-content warning from the pre-send check. */
function useCheck() {
  const tx = useTx();
  const label: Record<HoldReason, string> = {
    threat: tx("a threat", "ዛቻ"), targeting: tx("naming or exposing a person", "ሰውን መጥቀስ ወይም ማጋለጥ"), sexual_content: tx("sexual content", "ወሲባዊ ይዘት"),
    scam: tx("a money request or scam", "የገንዘብ ጥያቄ ወይም ማጭበርበር"), harassment: tx("insults or bullying", "ስድብ ወይም ማንገላታት"), victim_blaming: tx("blaming the person harmed", "ተጎጂውን መውቀስ"),
    unethical: tx("encouraging revenge, hacking or exposing someone", "በቀልን፣ ጠለፋን ወይም ማጋለጥን ማበረታታት"), hate: tx("hateful generalisations", "የጥላቻ አጠቃላይ ንግግር"), ai_flag: tx("something unsafe", "ደህንነቱ ያልተጠበቀ ነገር"), reported: tx("reported content", "ሪፖርት የተደረገ"),
  };
  const [flags, setFlags] = useState<HoldReason[] | null>(null);
  const run = async (body: string) => {
    const r = await api("/api/community/check", { body }).catch(() => null);
    const d = r?.ok ? await r.json() : { flags: [] };
    setFlags(d.flags ?? []);
    return { flags: (d.flags ?? []) as HoldReason[], pii: (d.pii ?? []) as PiiHit[] };
  };
  const box = flags?.length ? (
    <div className="mt-3 rounded-xl bg-amber/10 border border-amber/40 p-3 text-sm" role="alert">
      <div className="font-medium flex items-center gap-2"><Icon name="alert" className="size-4" />{tx("This may contain", "ይህ ሊይዝ ይችላል፦")} {flags.map((f) => label[f]).join(", ")}</div>
      <p className="mt-1 text-ink/65">{tx("Edit it, or send it and a moderator will check it before anyone sees it.", "ያስተካክሉት፣ ወይም ይላኩትና ማንም ከማየቱ በፊት ተቆጣጣሪ ይፈትሸዋል።")}</p>
    </div>
  ) : null;
  return { flags, setFlags, run, box };
}

function Composer({ topicLabels, piiLabels, handles, defaultTopic, onPosted }: {
  topicLabels: Record<string, string>; piiLabels: Record<PiiKind, string>; handles: Map<string, string>;
  defaultTopic: Topic; onPosted: (post: PublicPost, crisis: boolean) => void;
}) {
  const tx = useTx();
  const c = useComposer(piiLabels, handles);
  const check = useCheck();
  const [topic, setTopic] = useState<Topic>(defaultTopic);
  const [cw, setCw] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setTopic(defaultTopic), [defaultTopic]);

  async function toPreview() {
    setBusy(true); setOk(null);
    const r = await check.run(c.text);
    setBusy(false);
    if (r.pii.length) return c.setServerHits(r.pii);
    setPreview(true);
  }
  async function submit() {
    setBusy(true); setErr(null);
    const r = await api("/api/community", { body: c.text, topic, cw });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 422 && d.error === "pii") { c.setServerHits(d.hits); setPreview(false); return; }
    if (r.status === 429) return setErr(tx("You're posting quickly. Please wait a minute.", "በፍጥነት እየለጠፉ ነው። እባክዎ ትንሽ ይጠብቁ።"));
    if (!r.ok) return setErr(tx("Couldn't post. Please try again.", "መለጠፍ አልተቻለም። እንደገና ይሞክሩ።"));
    onPosted(d.post, d.crisis);
    c.setText(""); setCw(false); setPreview(false); check.setFlags(null);
    setOk(d.held ? tx("Sent to a moderator for review before it appears.", "ከመታየቱ በፊት ለተቆጣጣሪ ተልኳል።") : tx("Posted.", "ተለጥፏል።"));
  }

  return (
    <form className="card p-5" onSubmit={(e) => { e.preventDefault(); if (c.hits.length || c.text.trim().length < 2) return; if (!preview) void toPreview(); else void submit(); }}>
      {preview ? (
        <div className="rounded-xl border border-line bg-paper p-4">
          {cw && <div className="chip bg-ink text-white">{tx("Content warning", "የይዘት ማስጠንቀቂያ")}</div>}
          <p className="mt-1 whitespace-pre-wrap break-words"><Mentions text={c.text} /></p>
        </div>
      ) : (
        <div className="relative">
          <textarea value={c.text} onChange={(e) => { c.setText(e.target.value); check.setFlags(null); }} rows={3} maxLength={1500}
            className="w-full rounded-xl border border-line p-3 bg-white" aria-describedby="pii-help"
            placeholder={tx("Share without names, phone numbers or places. Type @ to mention someone.", "ስም፣ ስልክ ወይም ቦታ ሳይጠቅሱ ያጋሩ። ሰውን ለመጥቀስ @ ይጻፉ።")} />
          <MentionMenu text={c.text} handles={handles} onPick={c.setText} />
        </div>
      )}
      {preview && check.box}

      {c.hits.length > 0 && (
        <div id="pii-help" className="mt-3 rounded-xl bg-amber/10 border border-amber/40 p-3 text-sm" role="status">
          <div className="font-medium flex items-center gap-2"><Icon name="alert" className="size-4" />{tx("This may identify you or someone else. It can't be posted as is:", "ይህ እርስዎን ወይም ሌላን ሰው ሊለይ ይችላል፤ እንዳለ መለጠፍ አይቻልም፦")}</div>
          <p className="mt-2 text-ink/70 whitespace-pre-wrap break-words"><Highlighted text={c.text} hits={c.hits} /></p>
          <ul className="mt-2 flex flex-wrap gap-1.5">{c.chips}</ul>
          <button type="button" onClick={() => c.setText(redactPii(c.text))} className="btn btn-dark min-h-9 text-sm mt-3">{tx("Replace with [•••]", "በ[•••] ተካ")}</button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className="rounded-full border border-line h-9 px-3 text-sm bg-white" aria-label={tx("Topic", "ርዕስ")}>
          {(["support", "account", "evidence", "legal", "workplace"] as Topic[]).map((t) => <option key={t} value={t}>{topicLabels[t]}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-ink/70 cursor-pointer"><input type="checkbox" className="accent-rose size-4" checked={cw} onChange={(e) => setCw(e.target.checked)} />{tx("Content warning", "የይዘት ማስጠንቀቂያ")}</label>
        <div className="ms-auto flex gap-2">
          {preview && <button type="button" className="btn btn-ghost min-h-10" onClick={() => setPreview(false)}>{tx("Edit", "አስተካክል")}</button>}
          <button className="btn btn-primary min-h-10" disabled={busy || c.hits.length > 0 || c.text.trim().length < 2}>{busy ? "…" : preview ? (check.flags?.length ? tx("Send for review", "ለግምገማ ላክ") : tx("Post", "ለጥፍ")) : tx("Check", "ፈትሽ")}</button>
        </div>
      </div>
      {err && <p className="mt-2 text-sm text-rose" role="alert">{err}</p>}
      {ok && <p className="mt-2 text-sm text-[#11785d]" role="status">{ok}</p>}
    </form>
  );
}

// ------------------------------------------------------------------- post
const ROLE_LABELS: Record<string, [string, string]> = { lawyer: ["Lawyer", "ጠበቃ"], physician: ["Physician", "ሐኪም"], counselor: ["Counselor", "አማካሪ"], social_worker: ["Social worker", "ማኅበራዊ ሠራተኛ"] };

function ReportMenu({ onReport }: { onReport: (reason: string) => void }) {
  const tx = useTx();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const reasons: [string, string][] = [
    ["harassment", tx("Harassment", "ማንገላታት")], ["personal_info", tx("Personal information", "የግል መረጃ")], ["threat", tx("Threat", "ዛቻ")],
    ["sexual_content", tx("Sexual content", "ወሲባዊ ይዘት")], ["scam", tx("Scam", "ማጭበርበር")], ["unethical", tx("Unethical", "ሥነ-ምግባር የጎደለው")], ["other", tx("Other", "ሌላ")],
  ];
  if (done) return <span className="text-ink/50">{tx("Reported", "ሪፖርት ተደርጓል")}</span>;
  return (
    <span className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="hover:text-rose flex items-center gap-1"><Icon name="flag" className="size-3.5" />{tx("Report", "ሪፖርት")}</button>
      {open && (
        <ul className="absolute z-10 right-0 bottom-full mb-1 w-52 card py-1 shadow-lg">
          {reasons.map(([k, l]) => <li key={k}><button className="w-full px-3 h-9 text-start text-sm text-ink hover:bg-raised" onClick={() => { onReport(k); setOpen(false); setDone(true); }}>{l}</button></li>)}
        </ul>
      )}
    </span>
  );
}

function Author({ p, small = false }: { p: PublicPost; small?: boolean }) {
  const tx = useTx();
  const role = p.role && ROLE_LABELS[p.role];
  return (
    <>
      <span className={`${small ? "size-7 text-xs" : "size-9"} rounded-full grid place-items-center text-white font-semibold shrink-0`} style={{ background: p.expert ? "#11785d" : colorOf(p.alias) }}>{p.expert ? <Icon name="check" className="size-4" /> : p.alias[0]}</span>
      <b className="break-all">{p.alias}</b>
      {role && <span className="chip bg-mint/15 text-[#11785d]">{tx(role[0], role[1])}</span>}
      {p.expert && !role && <span className="chip bg-mint/15 text-[#11785d]">{tx("Professional", "ባለሙያ")}</span>}
      {p.mine && <span className="chip bg-rose/10 text-rose">{tx("You", "እርስዎ")}</span>}
    </>
  );
}

function PostCard({ p, topicLabel, supported, open, onToggle, onSupport, onReport, onDelete, piiLabels, handles, onReplied, onDeleteReply }: {
  p: PublicPost; topicLabel: string; supported: boolean; open: boolean; onToggle: () => void; onSupport: () => void; onReport: (reason: string) => void; onDelete: () => void;
  piiLabels: Record<PiiKind, string>; handles: Map<string, string>; onReplied: (reply: PublicPost, crisis: boolean) => void; onDeleteReply: (id: string) => Promise<boolean>;
}) {
  const tx = useTx();
  const [reveal, setReveal] = useState(!p.cw);
  return (
    <article id={`post-${p.id}`} className={`card p-5 scroll-mt-24 ${p.status === "held" ? "border-dashed border-amber/60" : ""}`}>
      <div className="flex items-center gap-2 text-sm flex-wrap">
        <Author p={p} />
        <span className="text-ink/40">· {ago(p.created)}</span>
        <span className="ms-auto chip bg-lilac">{topicLabel}</span>
      </div>
      {p.status === "held" && <div className="mt-2 chip bg-amber/15 text-[#8a5800]"><Icon name="clock" className="size-3" />{tx("Waiting for a moderator. Only you can see this.", "ተቆጣጣሪን በመጠባበቅ ላይ። ይህን የሚያዩት እርስዎ ብቻ ነዎት።")}</div>}
      {reveal ? (
        <div className="mt-3"><PostText text={p.body} className="whitespace-pre-wrap break-words text-[15px] leading-relaxed" /></div>
      ) : (
        <button onClick={() => setReveal(true)} className="mt-3 w-full rounded-xl bg-ink/5 border border-line p-4 text-sm text-ink/70 text-start flex items-center gap-2">
          <Icon name="eye" className="size-4" />{tx("Content warning. Tap to read.", "የይዘት ማስጠንቀቂያ። ለማንበብ ይንኩ።")}
        </button>
      )}
      {p.status === "published" && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <button onClick={onSupport} aria-pressed={supported} className={`chip px-3 py-1.5 border ${supported ? "bg-rose text-white border-rose" : "border-line hover:border-rose"}`}><Icon name="heart" className="size-3.5" />{tx("I hear you", "እሰማሻለሁ")} · {p.support}</button>
          <button onClick={onToggle} aria-expanded={open} className="chip px-3 py-1.5 border border-line hover:border-ink"><Icon name="chat" className="size-3.5" />{p.replies} {tx("replies", "ምላሾች")}</button>
          <span className="ms-auto flex gap-3 text-ink/50">
            {p.mine ? <button onClick={onDelete} className="hover:text-rose">{tx("Delete", "አጥፋ")}</button> : <ReportMenu onReport={onReport} />}
          </span>
        </div>
      )}
      {open && <Thread post={p} piiLabels={piiLabels} handles={handles} onReplied={onReplied} onDeleteReply={onDeleteReply} />}
    </article>
  );
}

function Thread({ post, piiLabels, handles, onReplied, onDeleteReply }: { post: PublicPost; piiLabels: Record<PiiKind, string>; handles: Map<string, string>; onReplied: (reply: PublicPost, crisis: boolean) => void; onDeleteReply: (id: string) => Promise<boolean> }) {
  const tx = useTx();
  const [replies, setReplies] = useState<PublicPost[] | null>(null);
  // Thread participants can be mentioned too.
  const all = useMemo(() => { const m = new Map(handles); for (const r of replies ?? []) if (!r.mine && !r.expert) m.set(r.alias, r.alias); if (!post.mine && !post.expert) m.set(post.alias, post.alias); return m; }, [handles, replies, post]);
  const c = useComposer(piiLabels, all);
  const check = useCheck();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => { const r = await api(`/api/community/${post.id}`, undefined, "GET"); if (r.ok) setReplies((await r.json()).replies); }, [post.id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function send() {
    if (c.hits.length || c.text.trim().length < 2) return;
    setBusy(true); setNote(null);
    // First press checks; if something is flagged, the second press sends it for review.
    if (check.flags === null) {
      const r = await check.run(c.text);
      if (r.pii.length) { setBusy(false); return c.setServerHits(r.pii); }
      if (r.flags.length) { setBusy(false); return; }
    }
    const r = await api("/api/community", { body: c.text, parent: post.id });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 422) { c.setServerHits(d.hits); return; }
    if (!r.ok) { setNote(tx("Couldn't post. Please try again.", "መለጠፍ አልተቻለም። እንደገና ይሞክሩ።")); return; }
    onReplied(d.post, d.crisis);
    c.setText(""); check.setFlags(null);
    setReplies((rs) => [...(rs ?? []), d.post]);
    if (d.held) setNote(tx("Sent to a moderator for review before it appears.", "ከመታየቱ በፊት ለተቆጣጣሪ ተልኳል።"));
  }
  async function del(rid: string) { if (await onDeleteReply(rid)) setReplies((rs) => (rs ?? []).filter((r) => r.id !== rid)); }
  const replyTo = (alias: string) => { c.setText(`@${alias} `); check.setFlags(null); input.current?.focus(); };

  return (
    <div className="mt-4 border-t border-line pt-4 space-y-3">
      {replies === null && <div className="text-sm text-ink/40">…</div>}
      {replies?.map((r) => (
        <div key={r.id} className="flex gap-2.5">
          <div className="rounded-2xl bg-lilac px-3.5 py-2.5 text-sm min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink/50"><Author p={r} small /> · {ago(r.created)}
              {r.status === "held" && <span className="chip bg-amber/15 text-[#8a5800]">{tx("Waiting for review", "ግምገማ በመጠባበቅ")}</span>}
              <span className="ms-auto flex gap-3">
                {!r.mine && r.status === "published" && <button className="hover:text-ink flex items-center gap-1" onClick={() => replyTo(r.expert ? r.alias.replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_]/gu, "") : r.alias)}><Icon name="reply" className="size-3.5" />{tx("Reply", "ምላሽ")}</button>}
                {r.mine && <button className="hover:text-rose" onClick={() => del(r.id)}>{tx("Delete", "አጥፋ")}</button>}
              </span>
            </div>
            <div className="mt-1"><PostText text={r.body} className="whitespace-pre-wrap break-words" /></div>
          </div>
        </div>
      ))}
      <form className="relative flex gap-2 items-start" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <div className="relative flex-1 min-w-0">
          <input ref={input} value={c.text} onChange={(e) => { c.setText(e.target.value); check.setFlags(null); }} maxLength={1500} className="w-full rounded-full border border-line px-4 h-11 text-sm" placeholder={tx("Write a kind reply. @ to mention", "ደግ ምላሽ ይጻፉ። ለመጥቀስ @")} aria-label={tx("Reply", "ምላሽ")} />
          <MentionMenu text={c.text} handles={all} onPick={(t) => { c.setText(t); input.current?.focus(); }} />
        </div>
        <button className="btn btn-dark min-h-11 text-sm" disabled={busy || c.hits.length > 0 || c.text.trim().length < 2}>{check.flags?.length ? tx("Send for review", "ለግምገማ ላክ") : tx("Reply", "ምላሽ")}</button>
      </form>
      {check.box}
      {c.hits.length > 0 && (
        <div className="rounded-xl bg-amber/10 border border-amber/40 p-3 text-sm" role="status">
          <ul className="flex flex-wrap gap-1.5">{c.chips}</ul>
          <button type="button" onClick={() => c.setText(redactPii(c.text))} className="btn btn-dark min-h-9 text-sm mt-2">{tx("Replace with [•••]", "በ[•••] ተካ")}</button>
        </div>
      )}
      {note && <p className="text-sm text-ink/60">{note}</p>}
    </div>
  );
}
