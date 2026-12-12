"use client";
// Admin side for platform staff (English only). Sign in with a staff account: moderators see the
// review queue and reports; admins also manage roles for staff and verified professionals.
import { useCallback, useEffect, useState } from "react";
import { authenticate, authHeaders, getToken, signOut } from "@/lib/account";
import { Icon, SecretInput } from "../ui";

type Post = { id: string; parent: string | null; alias: string; body: string; status: string; flags: string[]; created: number; author: string | null; reportCount: number };
type Report = { id: string; post: string; by: "member" | "rules" | "ai"; reason: string; note?: string; at: number };
type Person = { id: string; role: string; name: string };
type Data = { role: string; queue: Post[]; reported: Post[]; reports: Report[]; people: Person[] };

const ROLE_LABEL: Record<string, string> = { admin: "Admin", moderator: "Moderator", lawyer: "Lawyer", physician: "Physician", counselor: "Counselor / psychologist", social_worker: "Social worker", member: "Member" };
const BY_LABEL = { member: "Member report", rules: "Rules", ai: "AI reviewer" };
const when = (t: number) => new Date(t).toLocaleString();

async function api(body?: object) {
  const r = await fetch("/api/admin", body ? { method: "POST", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify(body) } : { headers: authHeaders(), cache: "no-store" });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
}

export default function AdminApp() {
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<"loading" | "signin" | "forbidden" | "ready">("loading");
  const [tab, setTab] = useState<"queue" | "reports" | "people">("queue");

  const load = useCallback(async () => {
    if (!getToken()) return setState("signin");
    const r = await api();
    if (r.status === 403) return setState("forbidden");
    if (!r.ok) return setState("signin");
    setData(r.data); setState("ready");
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const out = async () => { await signOut(); setData(null); setState("signin"); };

  return (
    <main className="min-h-dvh bg-paper text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center gap-3">
          <span className="grid place-items-center size-8 rounded-lg bg-ink text-white"><Icon name="shield" className="size-4" /></span>
          <span className="font-semibold">Gasha admin</span>
          {data && <span className="text-sm text-ink/50">{ROLE_LABEL[data.role]}</span>}
          {state === "ready" || state === "forbidden" ? <button onClick={out} className="ml-auto text-sm text-ink/60 hover:text-ink flex items-center gap-2"><Icon name="logout" className="size-4" />Sign out</button> : null}
        </div>
      </header>

      {state === "signin" && <SignIn onDone={load} />}
      {state === "forbidden" && <p className="mx-auto max-w-sm px-4 py-16 text-center text-ink/70">This account has no staff role. Ask an admin to grant one.</p>}
      {state === "ready" && data && (
        <div className="mx-auto max-w-5xl px-4 py-6">
          <nav className="flex gap-1 border-b border-line">
            {([["queue", `Review queue (${data.queue.length})`], ["reports", `Reported (${data.reported.length})`], ...(data.role === "admin" ? [["people", "Roles"]] : [])] as [typeof tab, string][]).map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)} className={`h-11 px-4 text-sm font-medium border-b-2 -mb-px ${tab === k ? "border-ink text-ink" : "border-transparent text-ink/55 hover:text-ink"}`}>{label}</button>
            ))}
          </nav>
          {tab === "queue" && <Queue posts={data.queue} reports={data.reports} reload={load} />}
          {tab === "reports" && <Reported posts={data.reported} reports={data.reports} reload={load} />}
          {tab === "people" && <People people={data.people} reload={load} />}
        </div>
      )}
    </main>
  );
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <form className="mx-auto max-w-sm px-4 py-16" onSubmit={async (e) => { e.preventDefault(); const r = await authenticate("login", id, pw); if ("error" in r) return setErr(({
        rate_limited: "Too many wrong tries from this network. Wait 15 minutes, then try again.",
        offline: "You're offline.",
        bad_id: "Enter a valid phone number or email.",
        wrong: "Wrong phone, email or password. If you haven't created an account on this site yet, create one in the app first: unlock the calculator, open My space, then Create account.",
      } as Record<string, string>)[r.error] ?? "Something went wrong. Try again."); onDone(); }}>
      <h1 className="text-2xl font-semibold">Staff sign in</h1>
      <label className="mt-6 block text-sm font-medium" htmlFor="admin-id">Phone or email</label>
      <input id="admin-id" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" className="mt-1.5 w-full rounded-xl border border-line px-3 h-12 bg-white" />
      <label className="mt-4 block text-sm font-medium">Password</label>
      <SecretInput className="mt-1.5" value={pw} onChange={setPw} autoComplete="current-password" />
      {err && <p role="alert" className="mt-3 text-sm text-rose">{err}</p>}
      <button className="btn btn-dark w-full mt-6" disabled={!id || !pw}>Sign in</button>
    </form>
  );
}

function PostBox({ p, reports, reload }: { p: Post; reports: Report[]; reload: () => void }) {
  const [warn, setWarn] = useState("");
  const [open, setOpen] = useState(false);
  const decide = async (decision: "approve" | "remove") => { await api({ action: "decide", post: p.id, decision }); reload(); };
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>{p.alias}</b>
        <span className="chip bg-amber/15 text-[#8a5800]">{p.status}</span>
        {p.parent && <span className="chip border border-line">reply</span>}
        {p.flags.map((f) => <span key={f} className="chip bg-rose/10 text-rose">{f.replace(/_/g, " ")}</span>)}
        <span className="ml-auto text-xs text-ink/45">{when(p.created)}</span>
      </div>
      <p className="mt-3 whitespace-pre-wrap break-words">{p.body}</p>
      {reports.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-ink/65">
          {reports.map((r) => <li key={r.id} className="flex gap-2"><Icon name="alert" className="size-4 shrink-0 mt-0.5" />{BY_LABEL[r.by]}: {r.reason.replace(/_/g, " ")}{r.note ? ` · ${r.note}` : ""}</li>)}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-dark min-h-9 text-sm" onClick={() => decide("approve")}><Icon name="check" className="size-4" />Approve</button>
        <button className="btn btn-ghost min-h-9 text-sm" onClick={() => decide("remove")}><Icon name="trash" className="size-4" />Remove</button>
        {p.author && <button className="btn btn-ghost min-h-9 text-sm" onClick={() => setOpen(!open)} aria-expanded={open}><Icon name="alert" className="size-4" />Warn author</button>}
      </div>
      {open && (
        <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); await api({ action: "warn", post: p.id, text: warn }); setWarn(""); setOpen(false); }}>
          <input value={warn} onChange={(e) => setWarn(e.target.value)} className="flex-1 min-w-0 rounded-xl border border-line px-3 h-10 text-sm" placeholder="Message the author sees in their notifications" />
          <button className="btn btn-dark min-h-10 text-sm" disabled={!warn.trim()}>Send</button>
        </form>
      )}
    </article>
  );
}

function Queue({ posts, reports, reload }: { posts: Post[]; reports: Report[]; reload: () => void }) {
  if (!posts.length) return <p className="py-12 text-center text-ink/55">Nothing waiting for review.</p>;
  return <div className="mt-6 space-y-4">{posts.map((p) => <PostBox key={p.id} p={p} reports={reports.filter((r) => r.post === p.id)} reload={reload} />)}</div>;
}

/** Published posts that members reported (fewer than 3 reports keeps them visible). */
function Reported({ posts, reports, reload }: { posts: Post[]; reports: Report[]; reload: () => void }) {
  if (!posts.length) return <p className="py-12 text-center text-ink/55">No open reports.</p>;
  return (
    <div className="mt-6 space-y-4">
      {posts.map((p) => (
        <div key={p.id}>
          <PostBox p={p} reports={reports.filter((r) => r.post === p.id)} reload={reload} />
          <button className="mt-2 text-sm text-ink/55 hover:text-ink" onClick={async () => { for (const r of reports.filter((x) => x.post === p.id)) await api({ action: "resolve", report: r.id }); reload(); }}>Dismiss reports, keep post</button>
        </div>
      ))}
    </div>
  );
}

function People({ people, reload }: { people: Person[]; reload: () => void }) {
  const [id, setId] = useState("");
  const [role, setRole] = useState("lawyer");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const errs: Record<string, string> = { bad_id: "Enter a valid phone number or email.", no_account: "No account with that phone or email. They must create one in the app first.", need_name: "Professionals need a public display name.", self: "You can't remove your own admin role." };
  const grant = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await api({ action: "grant", id, role, name });
    if (!r.ok) return setMsg(errs[r.data.error] ?? "Couldn't save.");
    setMsg("Saved."); setId(""); setName(""); reload();
  };
  return (
    <div className="mt-6 grid md:grid-cols-[1fr_320px] gap-6 items-start">
      <ul className="divide-y divide-line border-y border-line bg-white">
        {people.length === 0 && <li className="p-4 text-sm text-ink/55">No roles granted yet.</li>}
        {people.map((p) => (
          <li key={p.id} className="p-4 flex items-center gap-3 text-sm">
            <Icon name="user" className="size-5 text-ink/40" />
            <div className="flex-1 min-w-0"><div className="font-medium">{p.name || p.id}</div><div className="text-ink/55 truncate">{ROLE_LABEL[p.role]} · {p.id}</div></div>
            <button className="text-ink/55 hover:text-rose" onClick={async () => { const r = await api({ action: "revoke", id: p.id }); if (!r.ok) setMsg(errs[r.data.error] ?? "Couldn't save."); reload(); }}>Remove role</button>
          </li>
        ))}
      </ul>
      <form className="card p-5 space-y-3" onSubmit={grant}>
        <h2 className="font-semibold">Grant a role</h2>
        <input value={id} onChange={(e) => setId(e.target.value)} className="w-full rounded-xl border border-line px-3 h-11 text-sm" placeholder="Their phone or email" />
        <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full rounded-xl border border-line px-3 h-11 text-sm bg-white">
          {["lawyer", "physician", "counselor", "social_worker", "moderator", "admin"].map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
        {["lawyer", "physician", "counselor", "social_worker"].includes(role) && <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-line px-3 h-11 text-sm" placeholder="Public name, e.g. Dr. Hana Bekele" />}
        <button className="btn btn-dark w-full min-h-11 text-sm" disabled={!id}>Save</button>
        {msg && <p className="text-sm text-ink/70" role="status">{msg}</p>}
        <p className="text-xs text-ink/50">The person signs up in the app first. Professionals appear with a verified badge in the community and can be @mentioned.</p>
      </form>
    </div>
  );
}
