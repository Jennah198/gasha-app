"use client";
import { useState } from "react";
import { useI18n, usePick, useTx } from "@/lib/i18n";
import { kbById } from "@/lib/kb";
import { CATEGORY_LABELS, type Finding, type NormalizedConversation } from "@/lib/types";
import { Icon } from "../ui";

const LEVEL_STYLE: Record<Finding["concern_level"], string> = {
  repeated_pattern: "bg-rose text-white",
  concerning_signal: "bg-amber/20 text-[#8a5800]",
  needs_context: "bg-ink/10 text-ink/70",
};
const BAR: Record<Finding["concern_level"], string> = { repeated_pattern: "bg-rose", concerning_signal: "bg-amber", needs_context: "bg-ink/25" };

export default function FindingCard({ f, conv, nameOf, onSave, onDismiss, onCorrect, onEvidence, defaultOpen = false }: {
  defaultOpen?: boolean; f: Finding; conv: NormalizedConversation; nameOf: (pid: string) => string;
  onSave: () => void; onDismiss: () => void; onCorrect: (note: string) => void; onEvidence: (id: string) => void;
}) {
  const { t, base: lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const [open, setOpen] = useState(defaultOpen);
  const [correcting, setCorrecting] = useState(false);
  const [note, setNote] = useState("");
  const sender = (mid: string) => nameOf(conv.messages.find((m) => m.message_id === mid)?.sender_id ?? "");

  return (
    <article className={`card overflow-hidden ${f.user_disposition === "dismissed" ? "opacity-50" : ""}`}>
      <div className="flex">
        <div className={`w-1.5 shrink-0 ${BAR[f.concern_level]}`} />
        <div className="p-5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${LEVEL_STYLE[f.concern_level]}`}>{t(`concern_${f.concern_level}`)}</span>
            <span className="chip bg-lilac text-ink">{CATEGORY_LABELS[f.category][lang]}</span>
            {f.kind === "temporal_pattern" && <span className="chip bg-[#7c6cff]/15 text-[#4b3fd1]"><Icon name="clock" className="size-3" /> {tx("Time pattern", "የጊዜ ስርዓተ-ጥለት")}</span>}
            <span className="chip border border-line text-ink/60">{t("conf")}: {t(`conf_${f.confidence_band}`)}</span>
            {f.user_disposition === "saved" && <span className="chip bg-mint/15 text-mint"><Icon name="check" className="size-3" />{t("saved")}</span>}
            {f.user_disposition === "corrected" && <span className="chip bg-ink/10">{tx("Marked as not right", "ትክክል አይደለም ተብሏል")}</span>}
          </div>
          <button className="mt-3 text-left w-full" onClick={() => setOpen(!open)} aria-expanded={open}>
            <h3 className="font-bold text-lg leading-snug flex items-start gap-2">{f.title}<span className="ml-auto text-ink/40 text-sm font-semibold shrink-0">{open ? "−" : `+ ${f.evidence.length}`}</span></h3>
          </button>

          {open && (
            <div className="mt-3 space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-ink/50">{t("why")}</div>
                <p className="mt-1 text-[15px] text-ink/80">{f.explanation}</p>
                {f.pattern && <div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(f.pattern.metrics).map(([k, v]) => <span key={k} className="chip bg-lilac font-mono text-[11px]">{k.replace(/_/g, " ")}: {v}</span>)}</div>}
              </div>

              <div className="space-y-2">
                {f.evidence.map((e) => (
                  <button key={e.message_id + e.role} onClick={() => { onEvidence(e.message_id); document.getElementById(`msg-${e.message_id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                    className={`w-full text-left rounded-xl p-3 text-sm border transition hover:border-rose ${e.role === "primary" ? "bg-rose/5 border-rose/20" : "bg-lilac/60 border-line"}`}>
                    <div className="text-[11px] text-ink/50 flex gap-2"><span className="font-semibold text-ink/70">{sender(e.message_id)}</span>{e.timestamp?.replace("T", " ").slice(0, 16)}{e.role === "context" && <span className="chip bg-white py-0">{tx("context", "አውድ")}</span>}</div>
                    <div className="mt-0.5 break-words">“{e.excerpt}”</div>
                  </button>
                ))}
              </div>

              {f.alternative_interpretations.length > 0 && (
                <div><div className="text-xs font-bold uppercase tracking-wide text-ink/50">{t("other_readings")}</div>
                  <ul className="mt-1 text-sm text-ink/70 list-disc pl-5">{f.alternative_interpretations.map((a) => <li key={a}>{a}</li>)}</ul></div>
              )}

              <details className="text-sm">
                <summary className="cursor-pointer font-semibold text-ink/70">{t("cant_know")}</summary>
                <ul className="mt-2 text-ink/60 list-disc pl-5 space-y-1">{f.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
              </details>

              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-ink/50">{t("next_steps")}</div>
                <div className="mt-2 grid sm:grid-cols-2 gap-2">
                  {f.recommended_resources.map((id) => kbById(id)).filter(Boolean).map((r) => (
                    <details key={r!.id} className="rounded-xl border border-line p-3 text-sm">
                      <summary className="cursor-pointer font-semibold">{pick(r!, "title")}</summary>
                      <p className="mt-2 text-ink/70">{pick(r!, "summary")}</p>
                      <p className="mt-1 text-[11px] text-ink/45">{r!.source.publisher}{r!.review === "draft_pending_expert_review" ? ` · ${tx("draft, pending expert review", "ረቂቅ፣ የባለሙያ ግምገማ በመጠባበቅ ላይ")}` : ""}</p>
                    </details>
                  ))}
                </div>
              </div>

              {correcting ? (
                <div className="rounded-xl bg-lilac p-3">
                  <label className="text-sm font-semibold" htmlFor={`n-${f.finding_id}`}>{tx("What's wrong? (stays on your device)", "ምን ስህተት አለ? (በመሣሪያዎ ላይ ብቻ ይቀራል)")}</label>
                  <textarea id={`n-${f.finding_id}`} value={note} onChange={(e) => setNote(e.target.value)} className="mt-2 w-full rounded-lg border border-line p-2 text-sm bg-white" rows={2} placeholder={tx("e.g. this is my sister joking", "ለምሳሌ ይህ እህቴ እየቀለደች ነው")} />
                  <div className="mt-2 flex gap-2"><button className="btn btn-dark min-h-9 text-sm" onClick={() => { onCorrect(note); setCorrecting(false); }}>{tx("Save correction", "እርማት አስቀምጥ")}</button><button className="btn btn-ghost min-h-9 text-sm" onClick={() => setCorrecting(false)}>{tx("Cancel", "ሰርዝ")}</button></div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button className="btn btn-primary min-h-10 text-sm" disabled={f.user_disposition === "saved"} onClick={onSave}><Icon name={f.user_disposition === "saved" ? "check" : "lock"} className="size-4" />{f.user_disposition === "saved" ? t("saved") : t("save_vault")}</button>
                  <button className="btn btn-ghost min-h-10 text-sm" onClick={() => setCorrecting(true)}>{t("not_right")}</button>
                  <button className="btn btn-ghost min-h-10 text-sm" onClick={onDismiss}>{t("dismiss")}</button>
                </div>
              )}
              <p className="text-[11px] text-ink/40">{f.engine.type === "temporal_rules" ? tx("Deterministic rule", "ቋሚ ደንብ") : f.engine.type === "llm" ? `AI: ${f.engine.model}` : tx("On-device rules", "በመሣሪያ ላይ ደንቦች")} · {f.engine.policy_version} · {f.finding_id}</p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
