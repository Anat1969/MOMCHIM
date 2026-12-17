// One way to turn a conversation into a saved output, shared by the works page and the debate page.
import { api } from "@/api/client";
import { isDebate } from "@/lib/room";

export const short = (t, n) => { const s = String(t || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n)}…` : s; };

/** A debate message opens with the name of its expert: "**name:** ...". */
export function speakerOf(text, personas) {
  const plain = String(text || "").replace(/\*\*/g, "").trimStart();
  return [...personas].sort((a, b) => b.name.length - a.name.length).find((p) => plain.startsWith(`${p.name}:`)) || null;
}

/**
 * kind "verdict" is the ruling report of a debate: it is a report (kind "report") whose body holds "ruling" blocks.
 * Returns a draft ready for Output.create.
 */
export async function buildDraft({ kind, session, msgs, personas, derivedFrom = null }) {
  const messages = msgs.slice(-40).map((m, i) => ({ id: `m${i + 1}`, role: m.role, content: m.content }));
  const one = personas.find((x) => x.id === session.persona_id);
  const persona = isDebate(session)
    ? `עימות בין: ${personas.filter((p) => session.persona_id.includes(p.id)).map((p) => `${p.name} (${p.domain})`).join(", ")}`
    : one ? `${one.name}, ${one.domain}` : "מומחה";
  const out = await api.integrations.Core.ComposeOutput({ kind, persona, messages });
  const used = new Set(out.blocks.map((b) => b.source).filter(Boolean));
  return {
    kind: kind === "verdict" ? "report" : kind,
    title: out.title, insight: out.insight,
    body: [...out.blocks, ...(out.question ? [{ level: "question", heading: "", text: out.question, source: "" }] : [])],
    sources: messages.filter((m) => used.has(m.id)).map((m) => ({ id: m.id, role: m.role, text: short(m.content, 600) })),
    session_id: session.id, persona_id: session.persona_id, derived_from: derivedFrom,
  };
}

export const isVerdict = (work) => (work?.body || []).some((b) => b.level === "ruling");
