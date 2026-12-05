// parse -> redact -> classify (LLM, or on-device rules) -> deterministic temporal rules -> findings
import type { Finding, MessageLabel, NormalizedConversation } from "../types";
import { buildFindings, POLICY_VERSION } from "./findings";
import { redactConversation } from "./redact";
import { classifyWithRules } from "./rules";

export type EngineChoice = "ai" | "on_device";

export interface AnalysisResult {
  findings: Finding[];
  labels: MessageLabel[];
  engineUsed: "llm" | "rules";
  model: string | null;
  fallbackReason: string | null;
  redactedPreview: { id: string; from: string; text: string }[];
  ms: number;
}

export async function analyzeConversation(c: NormalizedConversation, choice: EngineChoice, baseUrl = ""): Promise<AnalysisResult> {
  const t0 = Date.now();
  const red = redactConversation(c);
  let labels: MessageLabel[] | null = null;
  let model: string | null = null;
  let fallbackReason: string | null = null;

  if (choice === "ai") {
    try {
      const res = await fetch(`${baseUrl}/api/classify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: red.messages }),
      });
      const data = await res.json();
      if (res.ok) {
        labels = data.labels;
        model = data.model;
      } else {
        fallbackReason = data.error === "no_llm_configured" ? "No AI key configured on this server." : "The AI service was unavailable.";
      }
    } catch {
      fallbackReason = "Could not reach the AI service (offline?).";
    }
  }
  const engineUsed = labels ? "llm" : "rules";
  if (!labels) labels = classifyWithRules(c);

  const engine: Finding["engine"] = { type: engineUsed, model, policy_version: POLICY_VERSION };
  return {
    findings: buildFindings(c, labels, engine),
    labels,
    engineUsed,
    model,
    fallbackReason,
    redactedPreview: red.messages.slice(0, 6),
    ms: Date.now() - t0,
  };
}
