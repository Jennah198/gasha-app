// Reports for the admin side: from members, from the rules engine and from the AI reviewer.
import { kvGet, kvSet } from "@/lib/kv";

export interface Report {
  id: string;
  post: string;
  by: "member" | "rules" | "ai";
  reason: string;
  note?: string;
  at: number;
  status: "open" | "resolved";
}

const KEY = "ga:reports";
export const listReports = async () => (await kvGet<Report[]>(KEY)) ?? [];

export async function addReport(r: Omit<Report, "id" | "at" | "status">) {
  const list = [{ ...r, id: Math.random().toString(36).slice(2, 10), at: Date.now(), status: "open" as const }, ...(await listReports())].slice(0, 500);
  await kvSet(KEY, list);
}

/** Resolves one report, or every open report about a post. */
export async function resolveReports(match: { id?: string; post?: string }) {
  await kvSet(KEY, (await listReports()).map((r) => ((match.id && r.id === match.id) || (match.post && r.post === match.post) ? { ...r, status: "resolved" as const } : r)));
}
