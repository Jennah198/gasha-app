"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { findPii, redactPii, type PiiHit, type PiiKind, type PublicPost, type Topic } from "@/lib/community/moderation";
import { useI18n, useTx } from "@/lib/i18n";
import { detectLang } from "@/lib/langdetect";
import { translate } from "@/lib/translate-client";
import { useNav } from "../nav";
import { Icon, PageHead } from "../ui";

// Per-tab memory only: which posts you wrote (delete tokens) and which you supported.
// Cleared on quick exit because the whole app remounts.
const ADJ = ["Blue", "Quiet", "Morning", "Rainy", "Golden", "Gentle", "Brave", "Silver", "Green", "Calm"];
const NOUN = ["Nile", "Acacia", "Star", "Coffee", "Entoto", "Meskel", "Birbirsa", "Adey", "Sunrise", "River"];
const newAlias = () => `${ADJ[Math.floor(Math.random() * ADJ.length)]}_${NOUN[Math.floor(Math.random() * NOUN.length)]}_${Math.floor(Math.random() * 90 + 10)}`;
const COLORS = ["#b8325e", "#7c6cff", "#11785d", "#b26a00", "#1f1a2e", "#0e7aa8", "#a23bb5"];
const colorOf = (s: string) => COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const ago = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? "•" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`; };

interface Mine { token: string; post: PublicPost }

const LANG_NAME: Record<string, { en: string; am: string; om: string }> = {
  am: { en: "Amharic", am: "አማርኛ", om: "Afaan Amaaraa" },
  om: { en: "Afaan Oromo", am: "ኦሮምኛ", om: "Afaan Oromoo" },
  en: { en: "English", am: "እንግሊዝኛ", om: "Afaan Ingiliffaa" },
};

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
  if (!needs) return <p className={className}>{text}</p>;
  const shown = !orig && out?.text ? out.text : text;
  return (
    <div>
      <p className={className} lang={!orig && out?.text ? lang : from}>{shown}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink/50">
        <Icon name="translate" className="size-3.5" />
        {out === null ? tx("Translating…", "እየተረጎመ…") : !out.text ? tx("Translation unavailable right now", "ትርጉም አሁን አይገኝም") : orig ? { en: `Original (${LANG_NAME[from].en})`, am: `ዋናው (${LANG_NAME[from].am})`, om: `Isa jalqabaa (${LANG_NAME[from].om})` }[lang] : { en: `Translated from ${LANG_NAME[from].en} (automatic, may be imperfect)`, am: `ከ${LANG_NAME[from].am} የተተረጎመ (አውቶማቲክ፣ ፍጹም ላይሆን ይችላል)`, om: `${LANG_NAME[from].om} irraa kan hiikame (ofumaan, guutuu dhiisuu danda'a)` }[lang]}
        {out?.text && <button className="font-semibold text-rose underline" onClick={() => setOrig(!orig)}>{orig ? tx("Show translation", "ትርጉሙን አሳይ") : tx("Show original", "ዋናውን አሳይ")}</button>}
      </div>
    </div>
  );
}

export default function Community() {
  const tx = useTx();
  const { go } = useNav();
  const TOPIC_LABEL: Record<Topic | "all", string> = {
    all: tx("All", "ሁሉም"), account: tx("Account safety", "የአካውንት ደህንነት"), evidence: tx("Evidence", "ማስረጃ"),
    support: tx("Support & feelings", "ድጋፍና ስሜት"), legal: tx("Legal questions", "የሕግ ጥያቄዎች"),
    workplace: tx("Workplace & school", "ሥራ ቦታና ትምህርት ቤት"), expert: tx("From verified experts", "ከተረጋገጡ ባለሙያዎች"),
  };
  const PII_LABEL: Record<PiiKind, string> = {
    phone: tx("phone number", "ስልክ ቁጥር"), email: tx("email", "ኢሜይል"), handle: tx("username / handle", "የተጠቃሚ ስም"), link: tx("link", "ሊንክ"),
    place: tx("neighbourhood / location", "ሰፈር / ቦታ"), institution: tx("school / workplace / institution", "ትምህርት ቤት / ሥራ ቦታ"), name: tx("a person's name", "የሰው ስም"),
  };

  const [alias, setAlias] = useState(newAlias);
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [fresh, setFresh] = useState<PublicPost[] | null>(null);
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [loading, setLoading] = useState(true);
  const [storage, setStorage] = useState<string>("");
  const [offline, setOffline] = useState(false);
  const [mine, setMine] = useState<Map<string, Mine>>(new Map());
  const [supported, setSupported] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);
  const known = useRef<Set<string>>(new Set());

  const load = useCallback(async (silent = false) => {
    try {
      const r = await fetch(`/api/community?topic=${topic}`, { cache: "no-store" });
      const d = await r.json();
      setStorage(d.storage); setOffline(false);
      if (silent && known.current.size) {
        const added = (d.posts as PublicPost[]).filter((p) => !known.current.has(p.id));
        if (added.length) { setFresh(d.posts); return; }
        setPosts(d.posts); // counts refresh quietly
      } else { setPosts(d.posts); setFresh(null); }
      known.current = new Set((d.posts as PublicPost[]).map((p) => p.id));
    } catch { setOffline(true); }
    setLoading(false);
  }, [topic]);

  useEffect(() => { setLoading(true); void load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") void load(true); }, 10_000);
    return () => clearInterval(t);
  }, [load]);

  const remember = (token: string, post: PublicPost) => setMine((m) => new Map(m).set(post.id, { token, post }));

  async function support(p: PublicPost) {
    const on = !supported.has(p.id);
    setSupported((s) => { const n = new Set(s); if (on) n.add(p.id); else n.delete(p.id); return n; });
    setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, support: x.support + (on ? 1 : -1) } : x)));
    await fetch(`/api/community/${p.id}/action`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: on ? "support" : "unsupport" }) });
  }
  async function report(p: PublicPost) {
    if (!confirm(tx("Report this post to moderators? After several reports it is hidden until reviewed.", "ይህን ልጥፍ ለተቆጣጣሪዎች ሪፖርት ላድርግ? ብዙ ሪፖርት ከደረሰው እስኪገመገም ይደበቃል።"))) return;
    const r = await fetch(`/api/community/${p.id}/action`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "report" }) });
    const d = await r.json();
    if (d.hidden) setPosts((ps) => ps.filter((x) => x.id !== p.id));
    alert(tx("Thank you. A moderator will review it.", "እናመሰግናለን። ተቆጣጣሪ ይገመግመዋል።"));
  }
  async function remove(id: string) {
    const m = mine.get(id);
    if (!m || !confirm(tx("Delete your post?", "ልጥፍዎን ላጥፋ?"))) return;
    await fetch(`/api/community/${id}`, { method: "DELETE", headers: { "x-post-token": m.token } });
    setMine((x) => { const n = new Map(x); n.delete(id); return n; });
    setPosts((ps) => ps.filter((p) => p.id !== id));
  }

  const heldMine = [...mine.values()].filter((m) => m.post.status === "held" && !m.post.parent);

  return (
    <>
      <PageHead tag="working" bg img="/img/women.webp" imgAlt="" eyebrow={tx("You are not alone", "ብቻዎን አይደሉም")} title={tx("Community", "ማኅበረሰብ")} sub={tx("A pseudonymous, moderated space to share and support each other. No real names, no direct messages, no images.", "በብዕር ስም፣ ቁጥጥር ያለበት የመደጋገፊያ ቦታ። እውነተኛ ስም፣ ቀጥተኛ መልዕክት ወይም ምስል የለም።")} />
      <div className="mx-auto max-w-6xl px-4 py-8 grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="space-y-4 min-w-0">
          {crisis && (
            <div className="rounded-2xl bg-rose text-white p-5" role="alert">
              <div className="font-bold flex items-center gap-2"><Icon name="alert" />{tx("You don't have to carry this alone.", "ይህን ብቻዎን መሸከም የለብዎትም።")}</div>
              <p className="mt-1 text-white/90 text-sm">{tx("If you might act on thoughts of hurting yourself, or you are in danger, please reach out now, if it is safe: Police 991 · Ambulance (Addis) 907.", "ራስዎን የመጉዳት ሐሳብ ካለዎት ወይም አደጋ ላይ ከሆኑ፣ ደህንነቱ የተጠበቀ ከሆነ አሁኑኑ ይደውሉ፦ ፖሊስ 991 · አምቡላንስ (አ.አ) 907።")}</p>
              <div className="mt-3 flex gap-2"><button className="btn bg-white text-ink min-h-10 text-sm" onClick={() => go("support")}>{tx("Find support", "ድጋፍ ያግኙ")}</button><button className="btn border border-white/50 min-h-10 text-sm" onClick={() => setCrisis(false)}>{tx("Close", "ዝጋ")}</button></div>
            </div>
          )}

          <Composer alias={alias} onNewAlias={() => setAlias(newAlias())} canChangeAlias={mine.size === 0} topicLabels={TOPIC_LABEL} piiLabels={PII_LABEL}
            defaultTopic={topic === "all" || topic === "expert" ? "support" : topic}
            onPosted={(token, post, isCrisis) => { remember(token, post); if (isCrisis) setCrisis(true); if (post.status === "published") { setPosts((ps) => [post, ...ps]); known.current.add(post.id); } }} />

          {heldMine.map(({ post }) => (
            <article key={post.id} className="card p-5 border-dashed border-amber/60">
              <div className="text-sm flex flex-wrap items-center gap-2"><b>{post.alias}</b><span className="chip bg-amber/15 text-[#8a5800]"><Icon name="clock" className="size-3" />{tx("Waiting for a moderator. Only you can see this.", "ተቆጣጣሪን በመጠባበቅ ላይ። ይህን የሚያዩት እርስዎ ብቻ ነዎት።")}</span></div>
              <p className="mt-2 whitespace-pre-wrap break-words">{post.body}</p>
              <p className="mt-2 text-xs text-ink/50">{tx("Posts that mention threats, target a person, or include sexual content or money requests are checked by a person before anyone sees them.", "ዛቻ፣ ሰውን ማነጣጠር፣ ወሲባዊ ይዘት ወይም የገንዘብ ጥያቄ ያላቸው ልጥፎች ማንም ከማየቱ በፊት በሰው ይገመገማሉ።")}</p>
            </article>
          ))}

          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="tablist">
            {(["all", "account", "evidence", "support", "legal", "workplace", "expert"] as const).map((t) => (
              <button key={t} role="tab" aria-selected={topic === t} onClick={() => setTopic(t)} className={`shrink-0 rounded-full px-4 h-10 text-sm font-semibold border ${topic === t ? "bg-ink text-white border-ink" : "border-line bg-white"}`}>{TOPIC_LABEL[t]}</button>
            ))}
          </div>

          {fresh && (
            <button className="w-full rounded-full bg-ink text-white py-2.5 text-sm font-bold shadow-lg" onClick={() => { setPosts(fresh); known.current = new Set(fresh.map((p) => p.id)); setFresh(null); }}>
              ↑ {tx("New posts. Tap to show.", "አዳዲስ ልጥፎች። ለማየት ይንኩ።")}
            </button>
          )}
          {offline && <div className="rounded-xl bg-amber/10 border border-amber/40 p-3 text-sm">{tx("Can't reach the community right now. Check your connection.", "አሁን ማኅበረሰቡን ማግኘት አልተቻለም።")}</div>}
          {loading && <div className="card p-8 text-center text-ink/50">…</div>}
          {!loading && posts.length === 0 && <div className="card p-8 text-center text-ink/60">{tx("No posts in this topic yet. You could be the first.", "በዚህ ርዕስ እስካሁን ልጥፍ የለም።")}</div>}

          {posts.map((p) => (
            <PostCard key={p.id} p={p} topicLabel={TOPIC_LABEL[p.topic]} isMine={mine.has(p.id)} supported={supported.has(p.id)} open={open === p.id}
              onToggle={() => setOpen(open === p.id ? null : p.id)} onSupport={() => support(p)} onReport={() => report(p)} onDelete={() => remove(p.id)}
              alias={alias} piiLabels={PII_LABEL} mine={mine}
              onReplied={(token, reply, isCrisis) => { remember(token, reply); if (isCrisis) setCrisis(true); if (reply.status === "published") setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, replies: x.replies + 1 } : x))); }}
              onDeleteReply={remove} />
          ))}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <div className="card p-5 text-sm">
            <h3 className="font-bold">{tx("Community rules", "የማኅበረሰብ ደንቦች")}</h3>
            <ul className="mt-2 list-disc pl-4 space-y-1.5 text-ink/70">
              <li>{tx("No real names, phone numbers, exact places, schools or workplaces.", "እውነተኛ ስም፣ ስልክ፣ ትክክለኛ ቦታ፣ ትምህርት ቤት ወይም ሥራ ቦታ አይጠቀሱም።")}</li>
              <li>{tx("Never name or accuse a specific person publicly.", "አንድን ሰው በይፋ በስም አይክሰሱ።")}</li>
              <li>{tx("No images and no direct messages in this version.", "በዚህ ስሪት ምስልና ቀጥተኛ መልዕክት የለም።")}</li>
              <li>{tx("Be kind. Believe people. Don't give orders; share what helped you.", "ደግ ይሁኑ። ሰዎችን ያምኑ። ትዕዛዝ አይስጡ፤ የረዳዎትን ያካፍሉ።")}</li>
              <li>{tx("Expert badges are issued only after human credential checks.", "የባለሙያ ምልክት የሚሰጠው በሰው ከተረጋገጠ በኋላ ብቻ ነው።")}</li>
              <li>{tx("18+ pilot until child-safeguarding review is complete.", "የሕፃናት ጥበቃ ግምገማ እስኪጠናቀቅ ለ18+ ብቻ።")}</li>
            </ul>
          </div>
          <div className="card p-5 text-sm">
            <h3 className="font-bold">{tx("How moderation works", "ቁጥጥሩ እንዴት ይሠራል")}</h3>
            <ol className="mt-2 list-decimal pl-4 space-y-1.5 text-ink/70">
              <li>{tx("Personal details are blocked before posting, on your device and again on the server.", "የግል መረጃ ከመለጠፉ በፊት በመሣሪያዎና በሰርቨር ላይ ይታገዳል።")}</li>
              <li>{tx("Threats, targeting, sexual content and scams wait for a human moderator.", "ዛቻ፣ ማነጣጠር፣ ወሲባዊ ይዘትና ማጭበርበር የሰው ተቆጣጣሪን ይጠብቃሉ።")}</li>
              <li>{tx("Three reports hide a post until it is reviewed.", "ሦስት ሪፖርቶች ልጥፉን እስኪገመገም ይደብቁታል።")}</li>
              <li>{tx("Posts expire after 30 days. No IP addresses are stored.", "ልጥፎች ከ30 ቀን በኋላ ይጠፋሉ። IP አድራሻ አይቀመጥም።")}</li>
            </ol>
            {storage === "memory" && <p className="mt-3 text-xs text-ink/45">{tx("Demo server storage: posts reset when the server restarts.", "የማሳያ ማከማቻ፦ ሰርቨሩ ሲጀመር ልጥፎች ይጠፋሉ።")}</p>}
          </div>
          <ModPanel />
        </aside>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ composer
function useComposer(piiLabels: Record<PiiKind, string>) {
  const [text, setText] = useState("");
  const hits = useMemo(() => findPii(text), [text]);
  const [serverHits, setServerHits] = useState<PiiHit[] | null>(null);
  const all = serverHits?.length ? serverHits : hits;
  const chips = all.map((h, i) => <li key={i} className="chip bg-white border border-amber/40">{piiLabels[h.kind]}: “{h.match}”</li>);
  return { text, setText: (t: string) => { setText(t); setServerHits(null); }, hits: all, chips, setServerHits };
}

function Highlighted({ text, hits }: { text: string; hits: PiiHit[] }) {
  const parts: React.ReactNode[] = [];
  let i = 0;
  hits.forEach((h, k) => { if (h.start >= i) { parts.push(text.slice(i, h.start)); parts.push(<mark key={k} className="bg-amber/40 rounded px-0.5">{text.slice(h.start, h.end)}</mark>); i = h.end; } });
  parts.push(text.slice(i));
  return <>{parts}</>;
}

function Composer({ alias, onNewAlias, canChangeAlias, topicLabels, piiLabels, defaultTopic, onPosted }: {
  alias: string; onNewAlias: () => void; canChangeAlias: boolean; topicLabels: Record<string, string>; piiLabels: Record<PiiKind, string>;
  defaultTopic: Topic; onPosted: (token: string, post: PublicPost, crisis: boolean) => void;
}) {
  const tx = useTx();
  const c = useComposer(piiLabels);
  const [topic, setTopic] = useState<Topic>(defaultTopic);
  const [cw, setCw] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  useEffect(() => setTopic(defaultTopic), [defaultTopic]);

  async function submit() {
    setBusy(true); setErr(null); setOk(null);
    const r = await fetch("/api/community", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: c.text, topic, alias, cw }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 422 && d.error === "pii") { c.setServerHits(d.hits); setPreview(false); return; }
    if (r.status === 429) return setErr(tx("You're posting quickly. Please wait a minute.", "በፍጥነት እየለጠፉ ነው። እባክዎ ትንሽ ይጠብቁ።"));
    if (!r.ok) return setErr(tx("Couldn't post. Please try again.", "መለጠፍ አልተቻለም። እንደገና ይሞክሩ።"));
    onPosted(d.token, d.post, d.crisis);
    c.setText(""); setCw(false); setPreview(false);
    setOk(d.held ? tx("Sent to a moderator for review before it appears.", "ከመታየቱ በፊት ለተቆጣጣሪ ተልኳል።") : tx("Posted. Thank you for sharing.", "ተለጥፏል። ስላካፈሉ እናመሰግናለን።"));
  }

  return (
    <form className="card p-5" onSubmit={(e) => { e.preventDefault(); if (c.hits.length || c.text.trim().length < 2) return; if (!preview) setPreview(true); else void submit(); }}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="size-8 rounded-full grid place-items-center text-white font-bold" style={{ background: colorOf(alias) }}>{alias[0]}</span>
        <span className="text-ink/60">{tx("Posting as", "የሚለጥፉት በ")}</span> <b>{alias}</b>
        {canChangeAlias && <button type="button" onClick={onNewAlias} className="chip border border-line hover:border-rose" title={tx("New random name", "አዲስ የዘፈቀደ ስም")}>↻</button>}
        <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className="ml-auto rounded-full border border-line h-9 px-3 text-sm bg-white" aria-label={tx("Topic", "ርዕስ")}>
          {(["support", "account", "evidence", "legal", "workplace"] as Topic[]).map((t) => <option key={t} value={t}>{topicLabels[t]}</option>)}
        </select>
      </div>

      {preview ? (
        <div className="mt-3 rounded-xl border border-line bg-lilac/50 p-4">
          <div className="text-xs font-bold text-ink/50 uppercase tracking-wide">{tx("Preview: how others will see it", "ቅድመ-ዕይታ፦ ሌሎች እንዴት እንደሚያዩት")}</div>
          {cw && <div className="mt-2 chip bg-ink text-white">{tx("Content warning", "የይዘት ማስጠንቀቂያ")}</div>}
          <p className="mt-2 whitespace-pre-wrap break-words">{c.text}</p>
        </div>
      ) : (
        <div className="relative mt-3">
          <textarea value={c.text} onChange={(e) => c.setText(e.target.value)} rows={4} maxLength={1500}
            className="w-full rounded-xl border border-line p-3 bg-white" aria-describedby="pii-help"
            placeholder={tx("Share without names, phone numbers, places, schools or workplaces…", "ስም፣ ስልክ፣ ቦታ፣ ትምህርት ቤት ወይም ሥራ ቦታ ሳይጠቅሱ ያጋሩ…")} />
          <span className="absolute bottom-3 right-3 text-[11px] text-ink/40">{c.text.length}/1500</span>
        </div>
      )}

      {c.hits.length > 0 && (
        <div id="pii-help" className="mt-3 rounded-xl bg-amber/10 border border-amber/40 p-3 text-sm" role="status">
          <div className="font-semibold flex items-center gap-2"><Icon name="alert" className="size-4" />{tx("This may identify you or someone else. It can't be posted as is:", "ይህ እርስዎን ወይም ሌላን ሰው ሊለይ ይችላል፤ እንዳለ መለጠፍ አይቻልም፦")}</div>
          <p className="mt-2 text-ink/70 whitespace-pre-wrap break-words"><Highlighted text={c.text} hits={c.hits} /></p>
          <ul className="mt-2 flex flex-wrap gap-1.5">{c.chips}</ul>
          <button type="button" onClick={() => c.setText(redactPii(c.text))} className="btn btn-dark min-h-9 text-sm mt-3">{tx("Replace with [•••]", "በ[•••] ተካ")}</button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-ink/70 cursor-pointer"><input type="checkbox" className="accent-rose size-4" checked={cw} onChange={(e) => setCw(e.target.checked)} />{tx("Add content warning", "የይዘት ማስጠንቀቂያ ጨምር")}</label>
        <div className="ml-auto flex gap-2">
          {preview && <button type="button" className="btn btn-ghost min-h-10" onClick={() => setPreview(false)}>{tx("Edit", "አስተካክል")}</button>}
          <button className="btn btn-primary min-h-10" disabled={busy || c.hits.length > 0 || c.text.trim().length < 2}>{busy ? "…" : preview ? tx("Post", "ለጥፍ") : tx("Preview", "ቅድመ-ዕይታ")}</button>
        </div>
      </div>
      {err && <p className="mt-2 text-sm text-rose font-semibold" role="alert">{err}</p>}
      {ok && <p className="mt-2 text-sm text-mint font-semibold" role="status">{ok}</p>}
    </form>
  );
}

// ------------------------------------------------------------------- post
function PostCard({ p, topicLabel, isMine, supported, open, onToggle, onSupport, onReport, onDelete, alias, piiLabels, mine, onReplied, onDeleteReply }: {
  p: PublicPost; topicLabel: string; isMine: boolean; supported: boolean; open: boolean; onToggle: () => void; onSupport: () => void; onReport: () => void; onDelete: () => void;
  alias: string; piiLabels: Record<PiiKind, string>; mine: Map<string, Mine>; onReplied: (token: string, reply: PublicPost, crisis: boolean) => void; onDeleteReply: (id: string) => void;
}) {
  const tx = useTx();
  const [reveal, setReveal] = useState(!p.cw);
  return (
    <article className={`card p-5 ${p.expert ? "border-mint/40" : ""}`}>
      <div className="flex items-center gap-2 text-sm flex-wrap">
        <span className="size-9 rounded-full grid place-items-center text-white font-bold shrink-0" style={{ background: p.expert ? "#19b38a" : colorOf(p.alias) }}>{p.expert ? <Icon name="check" className="size-4" /> : p.alias[0]}</span>
        <b className="break-all">{p.alias}</b>
        {p.expert && <span className="chip bg-mint/15 text-mint">{tx("Verified role (demo)", "የተረጋገጠ ሚና (ማሳያ)")}</span>}
        {isMine && <span className="chip bg-rose/10 text-rose">{tx("You", "እርስዎ")}</span>}
        <span className="text-ink/40">· {ago(p.created)}</span>
        <span className="ml-auto chip bg-lilac">{topicLabel}</span>
      </div>
      {reveal ? (
        <div className="mt-3"><PostText text={p.body} className="whitespace-pre-wrap break-words text-[15px] leading-relaxed" /></div>
      ) : (
        <button onClick={() => setReveal(true)} className="mt-3 w-full rounded-xl bg-ink/5 border border-line p-4 text-sm text-ink/70 text-left">
          <Icon name="eye" className="size-4 inline mr-1.5" />{tx("Content warning: this post describes a difficult experience. Tap to read.", "የይዘት ማስጠንቀቂያ፦ ይህ ልጥፍ አስቸጋሪ ገጠመኝ ይገልጻል። ለማንበብ ይንኩ።")}
        </button>
      )}
      {p.demo && <div className="mt-2 text-[11px] text-ink/40">{tx("Demo post (synthetic)", "የማሳያ ልጥፍ (ሰው ሰራሽ)")}</div>}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <button onClick={onSupport} aria-pressed={supported} className={`chip px-3 py-1.5 border ${supported ? "bg-rose text-white border-rose" : "border-line hover:border-rose"}`}>🤍 {tx("I hear you", "እሰማሻለሁ")} · {p.support}</button>
        <button onClick={onToggle} aria-expanded={open} className="chip px-3 py-1.5 border border-line hover:border-ink"><Icon name="chat" className="size-3.5" />{p.replies} {tx("replies", "ምላሾች")}</button>
        <span className="ml-auto flex gap-3 text-ink/50">
          {isMine ? <button onClick={onDelete} className="hover:text-rose">{tx("Delete", "አጥፋ")}</button> : <button onClick={onReport} className="hover:text-rose">{tx("Report", "ሪፖርት")}</button>}
        </span>
      </div>
      {open && <Thread id={p.id} alias={alias} piiLabels={piiLabels} mine={mine} onReplied={onReplied} onDeleteReply={onDeleteReply} />}
    </article>
  );
}

function Thread({ id, alias, piiLabels, mine, onReplied, onDeleteReply }: { id: string; alias: string; piiLabels: Record<PiiKind, string>; mine: Map<string, Mine>; onReplied: (token: string, reply: PublicPost, crisis: boolean) => void; onDeleteReply: (id: string) => void }) {
  const tx = useTx();
  const [replies, setReplies] = useState<PublicPost[] | null>(null);
  const c = useComposer(piiLabels);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const load = useCallback(async () => { const r = await fetch(`/api/community/${id}`, { cache: "no-store" }); if (r.ok) setReplies((await r.json()).replies); }, [id]);
  useEffect(() => { void load(); }, [load]);

  async function send() {
    if (c.hits.length || c.text.trim().length < 2) return;
    setBusy(true); setNote(null);
    const r = await fetch("/api/community", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: c.text, parent: id, alias }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 422) { c.setServerHits(d.hits); return; }
    if (!r.ok) { setNote(tx("Couldn't post. Please try again.", "መለጠፍ አልተቻለም። እንደገና ይሞክሩ።")); return; }
    onReplied(d.token, d.post, d.crisis);
    c.setText("");
    if (d.held) setNote(tx("Sent to a moderator for review before it appears.", "ከመታየቱ በፊት ለተቆጣጣሪ ተልኳል።"));
    else setReplies((rs) => [...(rs ?? []), d.post]);
  }
  async function del(rid: string) { await onDeleteReply(rid); setReplies((rs) => (rs ?? []).filter((r) => r.id !== rid)); }

  return (
    <div className="mt-4 border-t border-line pt-4 space-y-3">
      {replies === null && <div className="text-sm text-ink/40">…</div>}
      {replies?.map((r) => (
        <div key={r.id} className="flex gap-2.5">
          <span className="size-7 rounded-full grid place-items-center text-white text-xs font-bold shrink-0" style={{ background: colorOf(r.alias) }}>{r.alias[0]}</span>
          <div className="rounded-2xl bg-lilac px-3.5 py-2.5 text-sm min-w-0 flex-1">
            <div className="text-xs text-ink/50"><b className="text-ink/80">{r.alias}</b> · {ago(r.created)}{mine.has(r.id) && <> · <button className="hover:text-rose" onClick={() => del(r.id)}>{tx("Delete", "አጥፋ")}</button></>}</div>
            <div className="mt-0.5"><PostText text={r.body} className="whitespace-pre-wrap break-words" /></div>
          </div>
        </div>
      ))}
      <form className="flex gap-2 items-start" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input value={c.text} onChange={(e) => c.setText(e.target.value)} maxLength={1500} className="flex-1 min-w-0 rounded-full border border-line px-4 h-11 text-sm" placeholder={tx("Write a kind reply…", "ደግ ምላሽ ይጻፉ…")} aria-label={tx("Reply", "ምላሽ")} />
        <button className="btn btn-dark min-h-11 text-sm" disabled={busy || c.hits.length > 0 || c.text.trim().length < 2}>{tx("Reply", "ምላሽ")}</button>
      </form>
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

// -------------------------------------------------------------- moderator
function ModPanel() {
  const tx = useTx();
  const [key, setKey] = useState("");
  const [items, setItems] = useState<(PublicPost & { flags: string[]; reports: number })[] | null>(null);
  const [err, setErr] = useState(false);
  const load = async (k = key) => { const r = await fetch("/api/community/mod", { headers: { "x-mod-key": k }, cache: "no-store" }); if (!r.ok) { setErr(true); setItems(null); return; } setErr(false); setItems((await r.json()).posts); };
  const decide = async (id: string, decision: "approve" | "remove") => { await fetch("/api/community/mod", { method: "POST", headers: { "x-mod-key": key, "content-type": "application/json" }, body: JSON.stringify({ id, decision }) }); void load(); };
  return (
    <details className="card p-5 text-sm">
      <summary className="font-bold cursor-pointer">{tx("Moderator queue (prototype)", "የተቆጣጣሪ ወረፋ (ፕሮቶታይፕ)")}</summary>
      {items === null ? (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void load(); }}>
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} className="flex-1 min-w-0 rounded-xl border border-line px-3 h-10" placeholder={tx("Moderator key", "የተቆጣጣሪ ቁልፍ")} autoComplete="off" />
          <button className="btn btn-dark min-h-10 text-sm">{tx("Open", "ክፈት")}</button>
        </form>
      ) : items.length === 0 ? <p className="mt-3 text-ink/60">{tx("Nothing waiting for review.", "ለግምገማ የሚጠብቅ የለም።")}</p> : (
        <ul className="mt-3 space-y-3">
          {items.map((p) => (
            <li key={p.id} className="rounded-xl border border-line p-3">
              <div className="flex flex-wrap gap-1.5 text-xs"><b>{p.alias}</b><span className="chip bg-amber/15 text-[#8a5800]">{p.status}</span>{p.flags.map((f) => <span key={f} className="chip bg-rose/10 text-rose">{f}</span>)}{p.reports > 0 && <span className="chip bg-ink/10">{p.reports} reports</span>}</div>
              <p className="mt-1.5 whitespace-pre-wrap break-words">{p.body}</p>
              <div className="mt-2 flex gap-2"><button className="btn btn-dark min-h-8 text-xs" onClick={() => decide(p.id, "approve")}>{tx("Approve", "አጽድቅ")}</button><button className="btn btn-ghost min-h-8 text-xs" onClick={() => decide(p.id, "remove")}>{tx("Remove", "አስወግድ")}</button></div>
            </li>
          ))}
        </ul>
      )}
      {err && <p className="mt-2 text-rose">{tx("Wrong key, or moderation is not enabled on this server.", "የተሳሳተ ቁልፍ፣ ወይም ቁጥጥር አልነቃም።")}</p>}
    </details>
  );
}
