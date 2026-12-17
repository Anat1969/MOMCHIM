// Everything the cover, the opening page and the headings say about the room is computed here,
// from the data itself. No fixed numbers.
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";

export function useRoom() {
  const personas = useQuery({ queryKey: ["personas"], queryFn: () => api.entities.Persona.list("-updated_date") });
  const sessions = useQuery({ queryKey: ["all-sessions"], queryFn: () => api.entities.ChatSession.list("-updated_date") });
  const messages = useQuery({ queryKey: ["all-messages"], queryFn: () => api.entities.Message.list("created_date") });
  const outputs = useQuery({ queryKey: ["outputs"], queryFn: () => api.entities.Output.list("-created_date") });
  return {
    personas: personas.data ?? [],
    sessions: sessions.data ?? [],
    messages: messages.data ?? [],
    outputs: outputs.data ?? [],
    isLoading: personas.isLoading || sessions.isLoading || messages.isLoading,
    error: personas.error || sessions.error || messages.error,
  };
}

export const isDebate = (session) => String(session?.persona_id || "").startsWith("debate:");

/** The numbers and the insight of the room, each with what it does not prove. */
export function roomStats({ personas, sessions, messages, outputs }) {
  const bySession = new Map();
  messages.forEach((m) => bySession.set(m.session_id, (bySession.get(m.session_id) || 0) + 1));
  const byPersona = new Map();
  sessions.forEach((s) => {
    if (isDebate(s)) return;
    byPersona.set(s.persona_id, (byPersona.get(s.persona_id) || 0) + (bySession.get(s.id) || 0));
  });
  const asked = personas.filter((p) => (byPersona.get(p.id) || 0) > 0);
  const silent = personas.filter((p) => !(byPersona.get(p.id) || 0));
  const top = [...asked].sort((a, b) => byPersona.get(b.id) - byPersona.get(a.id))[0];
  const questions = messages.filter((m) => m.role === "user").length;
  const debates = sessions.filter(isDebate).length;

  let insight, caveat;
  if (!personas.length) {
    insight = "החדר ריק, והשאלה הראשונה מחכה";
    caveat = "בלי מומחים אין עדיין מה למדוד.";
  } else if (!questions) {
    insight = `${personas.length} מומחים מחכים לשאלה ראשונה`;
    caveat = "מספר המומחים לא מעיד על מגוון הדעות.";
  } else if (silent.length && silent.length >= asked.length) {
    insight = `${silent.length} מתוך ${personas.length} מומחים עוד לא נשאלו`;
    caveat = "מומחה שלא נשאל אינו בהכרח מיותר: ייתכן שהשאלה שלו עוד לא עלתה.";
  } else if (top) {
    const share = Math.round((byPersona.get(top.id) / Math.max(1, messages.length)) * 100);
    insight = `${share}% מהשיחה בחדר היא עם ${top.name}`;
    caveat = "כמות שיחה לא מעידה על איכות העצה, רק על ההרגל לשאול.";
  }
  return { byPersona, bySession, asked, silent, top, questions, debates, insight, caveat, outputs: outputs.length };
}
