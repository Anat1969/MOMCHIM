import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { personaColor, bySpectrum } from "@/lib/spectrum";
import SpectrumScale from "@/components/SpectrumScale";
import { buildDraft } from "@/lib/outputs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import EmptyState from "../components/EmptyState";
import FileUploadZone from "../components/FileUploadZone";

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function ResponseColumn({ persona, responses, isLoading }) {
  const personaResponses = responses.filter((r) => r.persona_id === persona.id);
  return (
    <div className="flex-1 min-w-[260px] bg-card overflow-hidden" data-voice-color={personaColor(persona)} style={{ boxShadow: "var(--shadow-1)", borderTop: `4px solid ${personaColor(persona)}` }}>
      <div className="p-4 border-b border-border/30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 flex items-center justify-center" style={{ background: personaColor(persona) }}>
            <span className="text-primary-foreground font-frank font-bold text-sm">{persona.name?.[0]}</span>
          </div>
          <div>
            <h4 className="font-bold font-frank text-foreground text-sm">{persona.name}</h4>
            <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{persona.domain}</p>
          </div>
        </div>
      </div>
      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
        {personaResponses.length === 0 && !isLoading && (
          <p className="text-sm text-muted-foreground text-center py-4">ממתין לשאלה...</p>
        )}
        {personaResponses.map((r, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm leading-relaxed prose prose-sm max-w-none"
          >
            <ReactMarkdown>{r.response}</ReactMarkdown>
            {i < personaResponses.length - 1 && <hr className="border-border/30 my-3" />}
          </motion.div>
        ))}
        {isLoading && (
          <div className="flex gap-1.5 justify-center py-4">
            <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function Confrontation() {
  const [selectedIds, setSelectedIds] = useState([]);
  const [question, setQuestion] = useState("");
  const [allResponses, setAllResponses] = useState([]);
  const [questionsAsked, setQuestionsAsked] = useState([]);
  const [isAsking, setIsAsking] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [attachedDoc, setAttachedDoc] = useState(null); // { file, url } or null
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  // The debate is kept in the cloud as it happens, so it can become an output later.
  const debateSession = useRef(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [ruling, setRuling] = useState(false);
  const [saved, setSaved] = useState(false); // the debate reached the cloud, so it can be ruled on
  const transcript = useRef([]);

  const { data: personas = [] } = useQuery({
    queryKey: ["personas"],
    queryFn: () => api.entities.Persona.list("-updated_date"),
  });

  const selectedPersonas = bySpectrum(personas.filter((p) => selectedIds.includes(p.id)));

  const togglePersona = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const handleAttachDoc = async (file) => {
    setIsUploadingDoc(true);
    const { file_url } = await api.integrations.Core.UploadFile({ file });
    setAttachedDoc({ file, url: file_url });
    setIsUploadingDoc(false);
  };

  const askQuestion = async () => {
    if (!question.trim() || selectedIds.length < 2 || isAsking) return;

    const currentQuestion = question.trim();
    setQuestionsAsked((prev) => [...prev, currentQuestion]);
    setQuestion("");
    setIsAsking(true);

    const previousContext = questionsAsked
      .map((q, i) => {
        const qResponses = allResponses.filter((r) => r.questionIndex === i);
        const responsesText = qResponses
          .map((r) => {
            const p = personas.find((p) => p.id === r.persona_id);
            return `${p?.name}: ${r.response}`;
          })
          .join("\n");
        return `שאלה: ${q}\n${responsesText}`;
      })
      .join("\n\n");

    const questionIndex = questionsAsked.length;
    const docContext = attachedDoc
      ? `\n\nמסמך מצורף לניתוח: ${attachedDoc.file.name}. נתח אותו לפי הגישה שלך ביחד עם מענה על השאלה.`
      : "";

    const promises = selectedPersonas.map(async (persona) => {
      const prompt = `${persona.system_prompt || ""}\n\n${
        previousContext ? `הקשר קודם:\n${previousContext}\n\n` : ""
      }שאלה: ${currentQuestion}${docContext}\n\nענה בתור ${persona.name} בעברית. תשובה ממוקדת ותמציתית.`;

      let response;
      try {
        response = await api.integrations.Core.InvokeLLM({
          prompt,
          ...(attachedDoc ? { file_urls: [attachedDoc.url] } : {}),
        });
      } catch (e) {
        response = `_לא התקבלה תשובה: ${e.message}_`;
      }

      return { persona_id: persona.id, response, questionIndex };
    });

    const results = await Promise.all(promises);
    setAllResponses((prev) => [...prev, ...results]);
    setIsAsking(false);

    try {
      if (!debateSession.current) {
        const created = await api.entities.ChatSession.create({
          persona_id: `debate:${selectedIds.join(",")}`,
          title: `עימות: ${currentQuestion}`.slice(0, 160),
          is_active: false,
        });
        debateSession.current = created.id;
      }
      const sid = debateSession.current;
      await api.entities.Message.create({ session_id: sid, role: "user", content: currentQuestion });
      transcript.current.push({ role: "user", content: currentQuestion });
      for (const r of results) {
        const p = personas.find((x) => x.id === r.persona_id);
        const content = `**${p?.name || "מומחה"}:** ${r.response}`;
        await api.entities.Message.create({ session_id: sid, role: "assistant", content });
        transcript.current.push({ role: "assistant", content });
      }
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ["all-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["all-messages"] });
    } catch (e) {
      setSaveError(e.message);
    }
  };

  // The debate ends in a ruling report: built here, kept in the cloud, and opened as an A4 sheet.
  const rule = async () => {
    if (!debateSession.current || ruling) return;
    setRuling(true); setSaveError("");
    try {
      const session = { id: debateSession.current, persona_id: `debate:${selectedIds.join(",")}` };
      const draft = await buildDraft({ kind: "verdict", session, msgs: transcript.current, personas });
      const row = await api.entities.Output.create(draft);
      await queryClient.invalidateQueries({ queryKey: ["outputs"] });
      navigate(`/works?o=${row.id}`);
    } catch (e) {
      setSaveError(e.message);
      setRuling(false);
    }
  };

  const exportText = () => {
    let text = "עימות מומחים\n" + "=".repeat(40) + "\n\n";
    text += `משתתפים: ${selectedPersonas.map((p) => p.name).join(", ")}\n`;
    if (attachedDoc) text += `מסמך: ${attachedDoc.file.name}\n`;
    text += "\n";

    questionsAsked.forEach((q, i) => {
      text += `שאלה ${i + 1}: ${q}\n` + "-".repeat(30) + "\n";
      const qResponses = allResponses.filter((r) => r.questionIndex === i);
      qResponses.forEach((r) => {
        const p = personas.find((p) => p.id === r.persona_id);
        text += `\n${p?.name}:\n${r.response}\n`;
      });
      text += "\n";
    });

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "עימות-מומחים.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <h1 className="page-title">שאלה אחת, כמה תשובות</h1>
        <p className="page-aim">בוחרים 2 עד 4 מומחים ושואלים פעם אחת. העימות מסתיים בכתבה מכריעה, מנקודת המבט של אדריכל העל.</p>
      </div>

      {personas.length < 2 ? (
        <EmptyState
          title="צריך לפחות שני מומחים"
          description="צור עוד מומחים כדי להתחיל עימות. כל מומחה יענה על אותה שאלה מנקודת המבט שלו."
        />
      ) : (
        <>
          {/* Persona Selection */}
          {questionsAsked.length === 0 && !isAsking && (
            <div className="mb-8">
              <p className="label mb-3">מי משתתף · נבחרו {selectedIds.length}, בין 2 ל-4 · ככל שהצבעים רחוקים, הפער גדול</p>
              <div className="mb-4"><SpectrumScale personas={personas.filter((p) => selectedIds.includes(p.id))} /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {bySpectrum(personas).map((p) => (
                  <button
                    key={p.id}
                    style={{ borderInlineStart: `6px solid ${personaColor(p)}` }}
                    onClick={() => togglePersona(p.id)}
                    type="button"
                    aria-pressed={selectedIds.includes(p.id)}
                    className="press p-4 text-right"
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox checked={selectedIds.includes(p.id)} />
                      <div>
                        <p className="font-bold font-frank">{p.name}</p>
                        <p className="text-xs opacity-70">{p.domain}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              {selectedIds.length === 1 && (
                <p className="text-sm text-accent mt-3">בחר עוד מומחה אחד לפחות</p>
              )}
            </div>
          )}

          {selectedIds.length >= 2 && (
            <>
              {/* Selected bar */}
              <div className="flex items-center gap-3 mb-6 p-4 rounded-xl bg-secondary/50 border border-border/30 flex-wrap">
                <p className="text-sm text-muted-foreground">משתתפים:</p>
                <div className="flex gap-2 flex-wrap flex-1">
                  {selectedPersonas.map((p) => (
                    <span key={p.id} className="px-3 py-1 text-xs font-medium" style={{ background: personaColor(p), color: "#fff" }}>
                      {p.name}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => { setSelectedIds([]); setAllResponses([]); setQuestionsAsked([]); setAttachedDoc(null); debateSession.current = null; transcript.current = []; setSaved(false); }}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  בחר מחדש
                </button>
                {questionsAsked.length > 0 && (
                  <button
                    onClick={exportText}
                    className="px-3 py-1.5 text-xs rounded-lg border border-accent/50 text-accent hover:bg-accent/10 transition-colors"
                  >
                    ייצוא כטקסט
                  </button>
                )}
                {questionsAsked.length > 0 && !isAsking && (
                  <button type="button" onClick={rule} disabled={ruling || !saved} data-rule className="press press-main btn">
                    {ruling ? "ההכרעה נכתבת..." : "כתבה מכריעה"}
                  </button>
                )}
                {saveError && <span className="text-xs text-destructive">לא נשמר: {saveError}</span>}
              </div>

              {/* Document attachment for confrontation */}
              <div className="mb-5 p-4 rounded-xl border border-border/30 bg-card">
                <p className="text-sm font-semibold text-foreground mb-2">
                  מסמך משותף לכל המומחים (אופציונלי)
                </p>
                {attachedDoc ? (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 p-2.5 rounded-lg bg-accent/10 border border-accent/30">
                      <p className="text-sm font-bold">{attachedDoc.file.name}</p>
                      <p className="text-xs text-muted-foreground">{formatSize(attachedDoc.file.size)}</p>
                    </div>
                    <button
                      onClick={() => setAttachedDoc(null)}
                      className="text-xs text-destructive hover:underline"
                    >
                      הסר מסמך
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <FileUploadZone
                      onFile={handleAttachDoc}
                      currentCount={0}
                      disabled={isUploadingDoc || isAsking}
                    />
                    {isUploadingDoc && (
                      <p className="text-xs text-muted-foreground animate-pulse">מעלה מסמך...</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      המסמך יועבר לכל המומחים לניתוח מקביל לפי גישתם
                    </p>
                  </div>
                )}
              </div>

              {/* Questions asked */}
              {questionsAsked.map((q, i) => (
                <div key={i} className="mb-4 p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-sm font-medium text-foreground">
                    <span className="text-accent font-bold">שאלה:</span> {q}
                  </p>
                </div>
              ))}

              {/* Response Columns */}
              <div className="flex gap-4 overflow-x-auto pb-4 mb-6">
                {selectedPersonas.map((p) => (
                  <ResponseColumn key={p.id} persona={p} responses={allResponses} isLoading={isAsking} />
                ))}
              </div>

              {/* Question Input */}
              <div className="flex gap-3" data-voice-row>
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && askQuestion()}
                  placeholder={
                    questionsAsked.length === 0
                      ? "כתוב את השאלה הראשונה — כל המומחים יענו עליה"
                      : "שאלת המשך — המומחים יענו בהתבסס על ההקשר הקודם"
                  }
                  className="flex-1 h-14 text-base bg-card border-border/30 focus:border-accent"
                  disabled={isAsking}
                />
                <Button
                  onClick={askQuestion}
                  disabled={!question.trim() || isAsking}
                  className="h-14 px-8 bg-primary hover:bg-primary/90 text-base font-bold"
                >
                  {isAsking ? "שואל את המומחים..." : "שלח לכולם"}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}