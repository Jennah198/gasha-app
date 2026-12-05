// TypeScript mirror of /schemas/*.schema.json (v1.0). The JSON Schemas are the
// source of truth; scripts/eval.ts validates pipeline output against them.

export type Platform = "telegram" | "whatsapp" | "screenshot";
export type Language = "am" | "en" | "am-latn" | "mixed" | "unknown";
export type TimestampConfidence = "exact" | "minute" | "ambiguous_date_order" | "unknown";

export interface Participant {
  participant_id: string;
  display_alias: string;
  is_self: boolean | null;
  message_count: number;
}

export interface NormalizedMessage {
  message_id: string;
  source_ref: string | null;
  sender_id: string;
  timestamp: string | null;
  timestamp_confidence: TimestampConfidence;
  text: string;
  language: Language;
  kind: "text" | "media_omitted" | "service" | "deleted";
  reply_to: string | null;
  edited: boolean;
  included: boolean;
}

export interface NormalizedConversation {
  schema_version: "1.0";
  conversation_id: string;
  source: {
    platform: Platform;
    format: "telegram_json" | "whatsapp_txt" | "screenshot_ocr";
    file_name: string | null;
    chat_title: string | null;
    parser_version: string;
    imported_at: string;
  };
  participants: Participant[];
  messages: NormalizedMessage[];
  time_window: { start: string | null; end: string | null };
  warnings: string[];
}

export const CATEGORIES = [
  "threats_intimidation",
  "blackmail_sextortion",
  "cyberstalking_surveillance",
  "harassment_sexual",
  "coercive_control",
  "impersonation_identity",
  "account_compromise_phishing",
  "nonconsensual_sharing",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type ConcernLevel = "concerning_signal" | "repeated_pattern" | "needs_context";
export type ConfidenceBand = "low" | "medium" | "high";
export type Disposition = "unreviewed" | "dismissed" | "corrected" | "saved";

export interface EvidenceRef {
  message_id: string;
  excerpt: string;
  timestamp: string | null;
  role: "primary" | "context";
}

export interface Finding {
  finding_id: string;
  conversation_id: string;
  kind: "message_signal" | "temporal_pattern";
  category: Category;
  concern_level: ConcernLevel;
  title: string;
  explanation: string;
  evidence: EvidenceRef[];
  pattern?: { rule_id: string; description: string; metrics: Record<string, number | string> } | null;
  confidence_band: ConfidenceBand;
  alternative_interpretations: string[];
  limitations: string[];
  recommended_resources: string[];
  engine: { type: "llm" | "rules" | "temporal_rules"; model: string | null; policy_version: string };
  user_disposition: Disposition;
  user_note?: string | null;
  created_at: string;
}

/** Per-message label produced by a classifier (LLM or rules) before findings are assembled. */
export interface MessageLabel {
  message_id: string;
  categories: Category[];
  confidence_band: ConfidenceBand;
  /** quoted/joking/consensual/ambiguous context that should soften the signal */
  context_flag: "none" | "quoted" | "joking_or_banter" | "consensual" | "ambiguous";
  reason: string;
  alternative_interpretation: string | null;
  /** recipient set a boundary ("stop", "አቁም") — used by temporal rules */
  is_boundary_statement: boolean;
}

export const CATEGORY_LABELS: Record<Category, { en: string; am: string; om: string }> = {
  threats_intimidation: { en: "Threats & intimidation", am: "ዛቻ እና ማስፈራራት", om: "Doorsisa fi sodaachisuu" },
  blackmail_sextortion: { en: "Blackmail / sextortion", am: "ማስፈራሪያ በግል ምስል / ጥቁር ማስፈራሪያ", om: "Suuraan doorsisuu / saalqunnamtiidhaan doorsisuu" },
  cyberstalking_surveillance: { en: "Cyberstalking & surveillance", am: "የመስመር ላይ ክትትል", om: "Toora interneetiin hordofuu" },
  harassment_sexual: { en: "Harassment & unwanted sexual content", am: "ትንኮሳ እና ያልተፈለገ ወሲባዊ ይዘት", om: "Dararaa fi qabiyyee saalaa hin barbaachisne" },
  coercive_control: { en: "Coercive control", am: "አስገዳጅ ቁጥጥር", om: "To'annaa dirqisiisaa" },
  impersonation_identity: { en: "Impersonation & identity abuse", am: "ማንነትን ማስመሰል", om: "Eenyummaa fakkeessuu" },
  account_compromise_phishing: { en: "Account compromise & phishing", am: "የአካውንት ስርቆት እና ማጭበርበሪያ ሊንክ", om: "Akkaawuntii hatuu fi liinkii gowwoomsaa" },
  nonconsensual_sharing: { en: "Non-consensual content sharing", am: "ያለፈቃድ ይዘት ማጋራት", om: "Hayyama malee qabiyyee qooduu" },
};
