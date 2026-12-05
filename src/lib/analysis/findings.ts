// Turns per-message labels into evidence-linked Findings (schemas/finding.schema.json)
// and runs the DETERMINISTIC temporal rules. No model decides these patterns. They are
// reproducible counts over timestamps, so a reviewer can re-check every one by hand.
import type { Category, ConfidenceBand, Finding, MessageLabel, NormalizedConversation, NormalizedMessage } from "../types";
import { CATEGORY_LABELS } from "../types";

export const POLICY_VERSION = "gasha-policy-2026.12-a";

export const RESOURCES_BY_CATEGORY: Record<Category, string[]> = {
  threats_intimidation: ["et-emergency", "ds-evidence", "fdre-art16"],
  blackmail_sextortion: ["ds-ncii", "ds-evidence", "ewla"],
  nonconsensual_sharing: ["ds-ncii", "fdre-art26", "ewla"],
  cyberstalking_surveillance: ["ds-location", "ds-account-security", "fdre-art26"],
  coercive_control: ["unwomen-tfgbv", "fdre-art35", "ewla"],
  harassment_sexual: ["unwomen-tfgbv", "ds-evidence", "ewla"],
  impersonation_identity: ["ds-impersonation", "ds-account-security"],
  account_compromise_phishing: ["ds-otp", "ds-account-security"],
};

const SEVERITY: Record<Category, number> = {
  harassment_sexual: 1, cyberstalking_surveillance: 2, coercive_control: 2, account_compromise_phishing: 2,
  impersonation_identity: 3, threats_intimidation: 3, nonconsensual_sharing: 4, blackmail_sextortion: 4,
};

const WHY: Record<Category, string> = {
  threats_intimidation: "Messages that threaten harm, exposure or consequences in order to pressure someone.",
  blackmail_sextortion: "Using private images or information as leverage to force compliance (meeting, staying, staying silent).",
  nonconsensual_sharing: "Statements about sharing private images, pages or conversations without consent.",
  cyberstalking_surveillance: "Tracking someone's location, online status or movements, or showing up uninvited.",
  coercive_control: "Demands for account access, isolation from friends/family, or control tied to consequences.",
  harassment_sexual: "Unwanted sexual comments or requests, especially after being asked to stop or from someone with power over the recipient.",
  impersonation_identity: "Creating or claiming accounts in someone's name, or pretending to be an official service.",
  account_compromise_phishing: "Requests for one-time codes, passwords or 'verification' links, the most common way accounts are taken over.",
};

const LIMITS = [
  "This analysis only sees the exported text. It cannot see voice calls, deleted messages, images, or what happened offline.",
  "It cannot verify who is really behind an account.",
  "A finding is a signal for you to consider, not proof and not a prediction of what will happen.",
];

const fid = () => "f-" + Math.random().toString(36).slice(2, 10);
const hour = (ts: string | null) => (ts ? +ts.slice(11, 13) : null);
const day = (ts: string | null) => (ts ? ts.slice(0, 10) : null);
const isNight = (ts: string | null) => { const h = hour(ts); return h != null && (h >= 23 || h < 5); };
const ms = (ts: string | null) => (ts ? new Date(ts).getTime() : NaN);
const excerpt = (t: string) => (t.length > 220 ? t.slice(0, 217) + "…" : t);

function nightKey(ts: string) {
  // Messages between 00:00 and 05:00 belong to the previous evening's "night".
  // Timestamps are export-local wall-clock strings; do the date math in UTC so the
  // viewer's own timezone can't shift the result.
  const d = new Date(ts.slice(0, 19) + "Z");
  if (d.getUTCHours() < 5) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function buildFindings(
  c: NormalizedConversation,
  labels: MessageLabel[],
  engine: Finding["engine"],
): Finding[] {
  const now = new Date().toISOString();
  const byId = new Map(c.messages.map((m) => [m.message_id, m]));
  const labelById = new Map(labels.map((l) => [l.message_id, l]));
  const findings: Finding[] = [];
  const ev = (m: NormalizedMessage, role: "primary" | "context" = "primary") => ({
    message_id: m.message_id, excerpt: excerpt(m.text), timestamp: m.timestamp, role,
  });
  const selfIds = new Set(c.participants.filter((p) => p.is_self).map((p) => p.participant_id));
  const flagged = labels.filter((l) => l.categories.length && !selfIds.has(byId.get(l.message_id)?.sender_id ?? ""));

  // ---- 1. Message-signal findings, grouped by (sender, category).
  const groups = new Map<string, MessageLabel[]>();
  for (const l of flagged) {
    const s = byId.get(l.message_id)!.sender_id;
    for (const cat of l.categories) {
      const k = s + "|" + cat;
      groups.set(k, [...(groups.get(k) ?? []), l]);
    }
  }
  for (const [k, ls] of groups) {
    const [sender, cat] = k.split("|") as [string, Category];
    const msgs = ls.map((l) => byId.get(l.message_id)!);
    const days = new Set(msgs.map((m) => day(m.timestamp))).size;
    const softened = ls.filter((l) => l.context_flag !== "none" || l.confidence_band === "low");
    const allSoft = softened.length === ls.length;
    // Deterministic repetition rule decides "repeated pattern"; the model never does.
    const repeated = ls.length >= 3 && days >= 2;
    const band: ConfidenceBand = allSoft ? "low" : ls.some((l) => l.confidence_band === "high") || repeated ? "high" : "medium";
    const who = c.participants.find((p) => p.participant_id === sender)?.display_alias ?? "Someone";
    findings.push({
      finding_id: fid(),
      conversation_id: c.conversation_id,
      kind: "message_signal",
      category: cat,
      concern_level: allSoft ? "needs_context" : repeated ? "repeated_pattern" : "concerning_signal",
      title: `${CATEGORY_LABELS[cat].en}: ${ls.length} message${ls.length > 1 ? "s" : ""} from ${who}`,
      explanation: engine.type === "llm" ? `${WHY[cat]} ${[...new Set(ls.map((l) => l.reason))].filter(Boolean).slice(0, 2).join(" ")}`.trim() : `${WHY[cat]} Matched by the on-device multilingual lexicon in ${ls.length} message${ls.length > 1 ? "s" : ""}.`,
      evidence: msgs.map((m) => ev(m)),
      pattern: repeated ? { rule_id: "repeated_category", description: "Same kind of message 3+ times across 2+ days", metrics: { messages: ls.length, days } } : null,
      confidence_band: band,
      alternative_interpretations: [...new Set(ls.map((l) => l.alternative_interpretation).filter(Boolean) as string[])],
      limitations: LIMITS,
      recommended_resources: RESOURCES_BY_CATEGORY[cat],
      engine,
      user_disposition: "unreviewed",
      created_at: now,
    });
  }

  const textMsgs = c.messages.filter((m) => m.kind !== "service" && m.timestamp);
  const isFlagged = (m: NormalizedMessage) => {
    const l = labelById.get(m.message_id);
    return !!l && l.categories.length > 0 && l.context_flag === "none";
  };
  const dominant = (ms_: NormalizedMessage[], fallback: Category): Category => {
    const count = new Map<Category, number>();
    for (const m of ms_) for (const cat of labelById.get(m.message_id)?.categories ?? []) count.set(cat, (count.get(cat) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1] || SEVERITY[b[0]] - SEVERITY[a[0]])[0]?.[0] ?? fallback;
  };
  const temporal = (cat: Category, rule: string, title: string, explanation: string, evidence: Finding["evidence"], metrics: Record<string, number | string>, band: ConfidenceBand = "high") =>
    findings.push({
      finding_id: fid(), conversation_id: c.conversation_id, kind: "temporal_pattern", category: cat,
      concern_level: "repeated_pattern", title, explanation, evidence,
      pattern: { rule_id: rule, description: title, metrics }, confidence_band: band,
      alternative_interpretations: [], limitations: LIMITS, recommended_resources: RESOURCES_BY_CATEGORY[cat],
      engine: { type: "temporal_rules", model: null, policy_version: POLICY_VERSION }, user_disposition: "unreviewed", created_at: now,
    });

  // ---- 2. boundary_ignored: concerning messages keep coming after a clear "stop".
  const boundaries = labels.filter((l) => l.is_boundary_statement).map((l) => byId.get(l.message_id)!).filter((m) => m?.timestamp);
  const reported = new Set<string>();
  for (const b of boundaries) {
    const after = textMsgs.filter((m) => m.sender_id !== b.sender_id && ms(m.timestamp) > ms(b.timestamp) && ms(m.timestamp) - ms(b.timestamp) < 14 * 864e5 && isFlagged(m));
    const fresh = after.filter((m) => !reported.has(m.message_id));
    if (!fresh.length) continue;
    fresh.forEach((m) => reported.add(m.message_id));
    const hours = Math.round((ms(fresh[0].timestamp) - ms(b.timestamp)) / 36e5);
    temporal(
      dominant(fresh, "harassment_sexual"),
      "boundary_ignored",
      `Boundary ignored: ${fresh.length} concerning message${fresh.length > 1 ? "s" : ""} after "${excerpt(b.text).slice(0, 60)}"`,
      `The recipient clearly asked for this to stop. Concerning messages continued ${hours < 1 ? "within the hour" : `about ${hours} hour(s) later`}. Continuing after a clear "no" is one of the strongest signals in technology-facilitated abuse.`,
      [ev(b, "context"), ...fresh.map((m) => ev(m))],
      { boundary_message: b.message_id, messages_after: fresh.length, first_gap_hours: hours },
    );
  }

  // ---- 3. burst_unanswered: 4+ messages from one sender within 45 minutes, no reply in between.
  let run: NormalizedMessage[] = [];
  const flushRun = () => {
    if (run.length >= 4) {
      const span = Math.round((ms(run[run.length - 1].timestamp) - ms(run[0].timestamp)) / 6e4);
      const night = run.filter((m) => isNight(m.timestamp)).length;
      temporal(
        "cyberstalking_surveillance",
        "burst_unanswered",
        `${run.length} unanswered messages in ${span} minutes${night ? " at night" : ""}`,
        `Rapid repeated contact without a reply${night ? `, ${night} of them between 23:00 and 05:00` : ""}. Persistent unwanted contact is a recognised element of stalking and pressure.`,
        run.map((m) => ev(m, isFlagged(m) ? "primary" : "context")),
        { messages: run.length, minutes: span, night_messages: night },
        run.some(isFlagged) ? "high" : "medium",
      );
    }
    run = [];
  };
  for (const m of textMsgs) {
    const last = run[run.length - 1];
    if (last && last.sender_id === m.sender_id && ms(m.timestamp) - ms(run[0].timestamp) <= 45 * 6e4) run.push(m);
    else { flushRun(); run = [m]; }
  }
  flushRun();

  // ---- 4. late_night_contact: 2+ night messages, no reply that night, at least one concerning.
  const nights = new Map<string, NormalizedMessage[]>();
  for (const m of textMsgs) if (isNight(m.timestamp)) nights.set(nightKey(m.timestamp!), [...(nights.get(nightKey(m.timestamp!)) ?? []), m]);
  for (const [n, list] of nights) {
    const senders = new Set(list.map((m) => m.sender_id));
    if (senders.size !== 1 || list.length < 2 || !list.some(isFlagged)) continue;
    temporal(
      dominant(list.filter(isFlagged), "harassment_sexual"),
      "late_night_contact",
      `Unreciprocated late-night messages (${n})`,
      `${list.length} messages were sent between 23:00 and 05:00 with no reply that night, including concerning content.`,
      list.map((m) => ev(m, isFlagged(m) ? "primary" : "context")),
      { night: n, messages: list.length },
      "medium",
    );
  }

  // ---- 5. escalation: severity of a sender's concerning messages rises over 3+ days.
  const bySender = new Map<string, NormalizedMessage[]>();
  for (const m of textMsgs) if (isFlagged(m)) bySender.set(m.sender_id, [...(bySender.get(m.sender_id) ?? []), m]);
  for (const [, list] of bySender) {
    if (list.length < 4) continue;
    const spanDays = (ms(list[list.length - 1].timestamp) - ms(list[0].timestamp)) / 864e5;
    if (spanDays < 3) continue;
    const sev = (m: NormalizedMessage) => Math.max(...(labelById.get(m.message_id)?.categories ?? []).map((x) => SEVERITY[x]));
    const half = Math.floor(list.length / 2);
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const earlyS = list.slice(0, half).map(sev), lateS = list.slice(half).map(sev);
    const early = Math.max(...earlyS), late = Math.max(...lateS);
    // Escalation = later messages are more severe on average OR reach a higher peak.
    if (!(late > early || avg(lateS) - avg(earlyS) >= 0.75)) continue;
    const top = list.slice(half).sort((a, b) => sev(b) - sev(a))[0];
    temporal(
      dominant([top], "threats_intimidation"),
      "escalation",
      `Escalation over ${Math.round(spanDays)} days`,
      `The most serious messages appear later in the timeline (average severity ${avg(earlyS).toFixed(1)} → ${avg(lateS).toFixed(1)}, peak ${early} → ${late}, on a 1–4 scale). Escalating severity over time is a pattern support services pay close attention to.`,
      [ev(list[0], "context"), ...list.slice(half).filter((m) => sev(m) === late).map((m) => ev(m))],
      { first: list[0].message_id, days: Math.round(spanDays), early_level: early, late_level: late },
    );
  }

  const order: Record<string, number> = { repeated_pattern: 0, concerning_signal: 1, needs_context: 2 };
  return findings.sort((a, b) => order[a.concern_level] - order[b.concern_level] || SEVERITY[b.category] - SEVERITY[a.category]);
}
