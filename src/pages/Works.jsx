// יצירות: פונה ליצר. שיחה הופכת לאחד מארבעה תוצרים, ארבעה מנגנוני חשיבה.
// המנוע רץ בתוך האפליקציה, בלחיצה. כל עובדה מצביעה על ההודעה שבה נאמרה.
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { useRoom, isDebate } from "@/lib/room";
import Rich from "@/components/Rich";
import { IconReport, IconArticle, IconEssay, IconCreation, IconPrint, IconShare, IconSave, IconTrash } from "@/components/icons";

export const KINDS = [
  { id: "report", name: "כתבה", verb: "מספרת", Icon: IconReport },
  { id: "article", name: "מאמר", verb: "מכריע", Icon: IconArticle },
  { id: "essay", name: "מסה", verb: "שואלת", Icon: IconEssay },
  { id: "creation", name: "יצירה", verb: "ממציאה", Icon: IconCreation },
];
const kindOf = (id) => KINDS.find((k) => k.id === id) || KINDS[0];
const LEVEL = { fact: "עובדה", interpretation: "פרשנות", hypothesis: "השערה", imagination: "דמיון" };
const short = (t, n) => { const s = String(t || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n)}…` : s; };
const day = (iso) => new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "2-digit" });

function Board({ work, personaName }) {
  const [openSource, setOpenSource] = useState(null);
  const kind = kindOf(work.kind);
  const sources = new Map((work.sources || []).map((s) => [s.id, s]));
  return (
    <article className="a4 rise" data-board>
      <p className="label" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <kind.Icon style={{ width: 18, color: "#7a1f2b" }} />{kind.name} · {kind.verb}{personaName ? ` · מתוך שיחה עם ${personaName}` : ""}
      </p>
      <h1>{work.title}</h1>
      {work.insight && <p style={{ fontSize: "var(--fs-h3)", margin: "0 0 20px" }}><mark className="insight">{work.insight}</mark></p>}
      <div style={{ display: "grid", gap: 14 }}>
        {(work.body || []).map((b, i) =>
          b.level === "question" ? (
            <div key={i} style={{ marginTop: 8, paddingTop: 14, borderTop: "1px solid var(--rule)" }}>
              <p className="label">השאלה שנשארת פתוחה</p>
              <p style={{ fontSize: "var(--fs-h3)", margin: "4px 0 0", fontFamily: "var(--font-frank)", fontWeight: 300 }}>{b.text}</p>
            </div>
          ) : (
            <section key={i} className={`blk blk-${b.level}`}>
              <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap", marginBottom: 4 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 500 }}>{b.heading}</h3>
                <span className={`lvl lvl-${b.level}`}>{LEVEL[b.level]}</span>
                {b.source && sources.has(b.source) && (
                  <button type="button" className="label no-print" style={{ textDecoration: "underline", cursor: "pointer", background: "none", border: 0 }}
                    aria-expanded={openSource === i} onClick={() => setOpenSource(openSource === i ? null : i)}>
                    מקור: הודעה {b.source.slice(1)}
                  </button>
                )}
              </div>
              <Rich text={b.text} />
              {openSource === i && (
                <blockquote style={{ margin: "8px 0 0", padding: "8px 12px", background: "var(--rule-soft)", fontSize: 14 }}>
                  <span className="label">{sources.get(b.source).role === "user" ? "ענת" : "המומחה"}</span>
                  <br />{short(sources.get(b.source).text, 420)}
                </blockquote>
              )}
            </section>
          )
        )}
      </div>
      <p className="label" style={{ marginTop: 24 }}>
        המקור היחיד של התוצר הוא השיחה. המומחה הוא דמות מדומה: "עובדה" כאן פירושה "כך נאמר בשיחה".
      </p>
    </article>
  );
}

export default function Works() {
  const room = useRoom();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [sessionId, setSessionId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const personaName = (pid) => (String(pid || "").startsWith("debate:") ? "כמה מומחים" : room.personas.find((p) => p.id === pid)?.name || "");

  const talks = useMemo(() => {
    const by = new Map();
    room.messages.forEach((m) => { if (!by.has(m.session_id)) by.set(m.session_id, []); by.get(m.session_id).push(m); });
    return room.sessions
      .map((s) => ({ ...s, msgs: by.get(s.id) || [] }))
      .filter((s) => s.msgs.length >= 2)
      .map((s) => ({ ...s, first: s.msgs.find((m) => m.role === "user")?.content || s.title }));
  }, [room.sessions, room.messages]);

  const saved = room.outputs;
  const shown = draft || saved.find((o) => o.id === params.get("o")) || null;
  const counts = Object.fromEntries(KINDS.map((k) => [k.id, saved.filter((o) => o.kind === k.id).length]));

  async function compose(kind, session, derivedFrom = null) {
    setError(""); setNote(""); setBusy(kind);
    try {
      const msgs = session.msgs.slice(-40).map((m, i) => ({ id: `m${i + 1}`, role: m.role, content: m.content }));
      const persona = isDebate(session) ? "עימות בין כמה מומחים" : (() => { const p = room.personas.find((x) => x.id === session.persona_id); return p ? `${p.name}, ${p.domain}` : "מומחה"; })();
      const out = await api.integrations.Core.ComposeOutput({ kind, persona, messages: msgs });
      const used = new Set(out.blocks.map((b) => b.source).filter(Boolean));
      setDraft({
        kind, title: out.title, insight: out.insight,
        body: [...out.blocks, ...(out.question ? [{ level: "question", heading: "", text: out.question, source: "" }] : [])],
        sources: msgs.filter((m) => used.has(m.id)).map((m) => ({ id: m.id, role: m.role, text: short(m.content, 600) })),
        session_id: session.id, persona_id: session.persona_id, derived_from: derivedFrom,
      });
      setParams({});
    } catch (e) {
      setError(`התוצר לא נבנה: ${e.message}`);
    }
    setBusy("");
  }

  async function keep() {
    setBusy("save"); setError("");
    try {
      const row = await api.entities.Output.create(draft);
      await queryClient.invalidateQueries({ queryKey: ["outputs"] });
      setDraft(null);
      setParams({ o: row.id });
      setNote("נשמר בענן, ומופיע בספרייה.");
    } catch (e) {
      setError(e.message);
    }
    setBusy("");
  }

  async function remove(work) {
    if (!window.confirm(`להסיר את "${work.title}" מהספרייה? אפשר לשחזר.`)) return;
    await api.entities.Output.delete(work.id);
    await queryClient.invalidateQueries({ queryKey: ["outputs"] });
    setParams({});
  }

  async function share(work) {
    const url = `${location.href.split("#")[0]}#/works?o=${work.id}`;
    if (navigator.share) { try { await navigator.share({ title: work.title, text: work.insight, url }); return; } catch { /* closed */ } }
    await navigator.clipboard.writeText(url);
    setNote("הקישור הועתק.");
  }

  const session = talks.find((t) => t.id === sessionId) || null;
  const next = shown && !draft ? KINDS[(KINDS.findIndex((k) => k.id === shown.kind) + 1) % KINDS.length] : null;
  const shownSession = shown ? talks.find((t) => t.id === shown.session_id) : null;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title">
          {saved.length ? <><span className="num">{saved.length}</span> תוצרים נולדו משיחות</> : "שיחה טובה לא נשארת בצ'אט"}
        </h1>
        <p className="page-aim">בוחרים שיחה, בוחרים מנגנון חשיבה, ומקבלים גיליון ערוך. כל פסקה מסומנת ברמת הידע שלה.</p>
      </div>

      <div className="golden-rev">
        <aside className="no-print" style={{ display: "grid", gap: 18 }}>
          <div>
            <p className="label">1 · השיחה</p>
            <div style={{ display: "grid", gap: 6, marginTop: 6, maxHeight: "32vh", overflow: "auto", padding: 2 }}>
              {room.isLoading && <p className="label">טוען מהענן...</p>}
              {!room.isLoading && !talks.length && <p style={{ fontSize: 14, margin: 0 }}>אין עדיין שיחה עם שאלה ותשובה. שואלים מומחה, וחוזרים לכאן.</p>}
              {talks.map((t) => (
                <button key={t.id} type="button" className="press pick" aria-pressed={sessionId === t.id} onClick={() => setSessionId(t.id)}>
                  <span style={{ fontFamily: "var(--font-frank)", fontWeight: 400 }}>{short(t.first, 64)}</span>
                  <span className="label">{isDebate(t) ? "עימות" : personaName(t.persona_id)} · <span className="num">{t.msgs.length}</span> הודעות · {day(t.created_date)}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">2 · מנגנון החשיבה</p>
            <div className="kinds" style={{ marginTop: 6 }}>
              {KINDS.map(({ id, name, verb, Icon }) => (
                <button key={id} type="button" className="press kind" disabled={!session || !!busy} onClick={() => compose(id, session)} title={`${name}: ${verb}`}>
                  <Icon />{busy === id ? "נבנה..." : name}<small>{verb}</small>
                </button>
              ))}
            </div>
            {!session && talks.length > 0 && <p className="label" style={{ marginTop: 6 }}>קודם בוחרים שיחה.</p>}
          </div>

          {error && <p role="alert" style={{ color: "#A32D2D", margin: 0, fontSize: 14 }}>{error}</p>}
          {note && <p role="status" style={{ color: "#085041", margin: 0, fontSize: 14 }}>{note}</p>}

          <div>
            <p className="label">הספרייה · {KINDS.map((k) => `${k.name} ${counts[k.id]}`).join(" · ")}</p>
            <div style={{ display: "grid", gap: 6, marginTop: 6, maxHeight: "30vh", overflow: "auto", padding: 2 }}>
              {!saved.length && <p style={{ fontSize: 14, margin: 0 }}>הספרייה ריקה. התוצר הראשון ייווצר בלחיצה אחת.</p>}
              {saved.map((o) => {
                const k = kindOf(o.kind);
                return (
                  <button key={o.id} type="button" className="press pick" aria-pressed={!draft && params.get("o") === o.id}
                    onClick={() => { setDraft(null); setNote(""); setParams({ o: o.id }); }}>
                    <span style={{ display: "flex", gap: 8, alignItems: "center", fontFamily: "var(--font-frank)", fontWeight: 400 }}>
                      <k.Icon style={{ width: 18, flex: "none" }} />{short(o.title, 52)}
                    </span>
                    <span className="label">{k.name} · {day(o.created_date)}{o.derived_from ? " · המשך של תוצר קודם" : ""}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section>
          {shown ? (
            <>
              <div className="no-print" style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 12 }}>
                {draft ? (
                  <>
                    <button type="button" className="press press-main btn" disabled={!!busy} onClick={keep}><IconSave style={{ width: 18 }} />{busy === "save" ? "שומר..." : "הוספה לספרייה"}</button>
                    <button type="button" className="press btn" onClick={() => setDraft(null)}>ויתור</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="press btn" onClick={() => window.print()}><IconPrint style={{ width: 18 }} />הדפסה ו-PDF</button>
                    <button type="button" className="press btn" onClick={() => share(shown)}><IconShare style={{ width: 18 }} />שיתוף</button>
                    {next && shownSession && (
                      <button type="button" className="press btn" disabled={!!busy} onClick={() => compose(next.id, shownSession, shown.id)}>
                        <next.Icon style={{ width: 18 }} />{busy === next.id ? "נבנה..." : `המשך ל${next.name}`}
                      </button>
                    )}
                    <button type="button" className="press btn" onClick={() => remove(shown)} title="הסרה מהספרייה" aria-label="הסרה מהספרייה"><IconTrash style={{ width: 18 }} /></button>
                  </>
                )}
              </div>
              <Board work={shown} personaName={personaName(shown.persona_id)} />
            </>
          ) : (
            <div className="a4" style={{ display: "grid", alignContent: "center", gap: 18 }}>
              <p className="label">ארבעה תוצרים, ארבעה מנגנוני חשיבה</p>
              {KINDS.map(({ id, name, verb, Icon }) => (
                <div key={id} style={{ display: "grid", gridTemplateColumns: "32px 5em minmax(0,1fr)", gap: 12, alignItems: "center" }}>
                  <Icon style={{ width: 28, color: "#7a1f2b" }} />
                  <strong style={{ fontFamily: "var(--font-frank)", fontWeight: 500, fontSize: "var(--fs-h3)" }}>{name}</strong>
                  <span>{{ report: "תחקיר שמספר סיפור, ומשאיר שאלה פתוחה.", article: "ניתוח שמכריע, ואומר מה עוד לא ידוע.", essay: "ערעור על הנחת יסוד, עד שאלה טובה יותר.", creation: "דמיון מבוסס: ניסוי מחשבתי, מסומן כדמיון." }[id]} <span className="label">{verb}</span></span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
