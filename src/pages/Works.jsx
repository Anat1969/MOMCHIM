// יצירות: פונה ליצר. שיחה הופכת לאחד מארבעה תוצרים, ארבעה מנגנוני חשיבה.
// המנוע רץ בתוך האפליקציה, בלחיצה. כל עובדה מצביעה על ההודעה שבה נאמרה.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import { api, getFile } from "@/api/client";

import { useRoom, isDebate } from "@/lib/room";
import Rich from "@/components/Rich";
import { buildDraft, isVerdict, short, speakerOf } from "@/lib/outputs";
import { personaColor } from "@/lib/spectrum";
import SpectrumScale from "@/components/SpectrumScale";
import { IconReport, IconArticle, IconEssay, IconCreation, IconPrint, IconShare, IconSave, IconTrash } from "@/components/icons";

export const KINDS = [
  { id: "report", name: "כתבה", verb: "מספרת", Icon: IconReport },
  { id: "article", name: "מאמר", verb: "מכריע", Icon: IconArticle },
  { id: "essay", name: "מסה", verb: "שואלת", Icon: IconEssay },
  { id: "creation", name: "יצירה", verb: "ממציאה", Icon: IconCreation },
];
const kindOf = (id) => KINDS.find((k) => k.id === id) || KINDS[0];
const LEVEL = { fact: "עובדה", interpretation: "פרשנות", hypothesis: "השערה", imagination: "דמיון" };
export const VERDICT_BY = "אדריכל העל המתכנן, בתיאום עם אדריכל העיר המכוון";
const day = (iso) => new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "2-digit" });

function Ruling({ block, onSave }) {
  const [text, setText] = useState(null);
  const editing = text !== null;
  return (
    <section className="blk blk-ruling" data-ruling>
      <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap", marginBottom: 4 }}>
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>{block.heading}</h3>
        <span className="lvl lvl-ruling">{block.approved ? "הכרעה" : "הצעת הכרעה"}</span>
        {onSave && !editing && (
          <button type="button" className="label no-print" style={{ textDecoration: "underline", cursor: "pointer", background: "none", border: 0 }}
            onClick={() => setText(block.text.replace(/\*\*/g, ""))}>{block.approved ? "עריכה" : "להכריע בעצמי"}</button>
        )}
        {onSave && !editing && !block.approved && (
          <button type="button" className="label no-print" style={{ textDecoration: "underline", cursor: "pointer", background: "none", border: 0 }}
            onClick={() => onSave(block.text)}>אישור ההצעה</button>
        )}
      </div>
      {editing ? (
        <div className="no-print" style={{ display: "grid", gap: 6 }} data-voice-row>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} aria-label={block.heading}
            style={{ width: "100%", padding: 10, border: 0, boxShadow: "var(--shadow-1)", font: "inherit", background: "#fff" }} />
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="press press-main btn" disabled={!text.trim()} onClick={() => { onSave(text.trim()); setText(null); }}>שמירת ההכרעה</button>
            <button type="button" className="press btn" onClick={() => setText(null)}>ביטול</button>
          </div>
        </div>
      ) : <Rich text={block.text} />}
    </section>
  );
}

// The image prompt is English and sits in a button: a click copies it. The Hebrew sentence reads the insight for the reader.
function Illustration({ work, onMake }) {
  const [copied, setCopied] = useState(false);
  const [making, setMaking] = useState(false);
  const ill = work.illustration?.prompt ? work.illustration : null;
  async function copy() {
    await navigator.clipboard.writeText(ill.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  async function make() {
    setMaking(true);
    try { await onMake(); } finally { setMaking(false); }
  }
  return (
    <div className="illus-text">
      <p className="label">המחשת התובנה</p>
      {ill ? (
        <>
          <p data-illus-sentence style={{ fontFamily: "var(--font-frank)", fontWeight: 300, fontSize: "var(--fs-h3)", margin: "4px 0 8px" }}>{ill.sentence}</p>
          <button type="button" data-illus-copy dir="ltr" lang="en" onClick={copy} title="Copy the image prompt"
            style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px", background: "var(--rule-soft)", border: 0, cursor: "pointer", font: "inherit", fontSize: 14, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
            {ill.prompt}
          </button>
          <span className="label no-print">{copied ? "Copied" : "לחיצה על הפרומפט באנגלית מעתיקה אותו"}</span>
        </>
      ) : onMake ? (
        <button type="button" className="press btn no-print" disabled={making} onClick={make}>{making ? "בונה..." : "בניית פרומפט המחשה"}</button>
      ) : (
        <p className="label">עוד אין פרומפט להמחשה</p>
      )}
    </div>
  );
}

// A square frame for the picture made from the prompt. A picture comes by drag, by paste (Ctrl+V) or by a file choice,
// always into this frame. It prints with the download; the buttons do not print.
function ImageFrame({ image, onAttach }) {
  const [src, setSrc] = useState(null);
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!image) { setSrc(null); return undefined; }
    let url = null;
    let alive = true;
    getFile(image).then(({ blob }) => { if (alive) { url = URL.createObjectURL(blob); setSrc(url); } }).catch(() => setSrc(null));
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [image]);
  const pick = (file) => { if (file?.type?.startsWith("image/") && onAttach) onAttach(file); };
  return (
    <div className="image-frame" data-image-frame tabIndex={0} aria-label="מסגרת לתמונה, יחס 1:1: גרירה, הדבקה או בחירת קובץ"
      style={over ? { background: "var(--rule-soft)" } : undefined}
      onDragOver={(e) => { if (!onAttach) return; e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer?.files?.[0]); }}
      onPaste={(e) => { const f = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"))?.getAsFile(); if (f) { e.preventDefault(); pick(f); } }}>
      {src ? <img src={src} alt="התמונה שנוצרה מהפרומפט" data-image-picture style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        : <span className="label">מקום לתמונה · 1:1</span>}
      {onAttach && (
        <label className="label no-print" style={{ position: "absolute", bottom: 6, insetInlineStart: 6, insetInlineEnd: 6, background: "#fff", padding: "2px 6px", cursor: "pointer", textDecoration: "underline" }}>
          {src ? "החלפה: גרירה, הדבקה או בחירה" : "גרירה, הדבקה (Ctrl+V) או בחירת קובץ"}
          <input type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      )}
    </div>
  );
}

function Board({ work, personaName, personas = [], onRule, onMake = null, onAttach = null }) {
  const [openSource, setOpenSource] = useState(null);
  const verdict = isVerdict(work);
  const kind = verdict ? { ...kindOf("report"), name: "כתבה מכריעה", verb: "מכריעה", Icon: IconArticle } : kindOf(work.kind);
  const sources = new Map((work.sources || []).map((s) => [s.id, s]));
  const speaker = (b) => (b.source && sources.has(b.source) && sources.get(b.source).role !== "user" ? speakerOf(sources.get(b.source).text, personas) : null);
  const voices = verdict ? [...new Map((work.body || []).map(speaker).filter(Boolean).map((p) => [p.id, p])).values()] : [];
  return (
    <article className="a4 rise" data-board>
      <p className="label" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <kind.Icon style={{ width: 18, color: "#7a1f2b" }} />{kind.name} · {kind.verb}{verdict ? ` · ${VERDICT_BY}` : personaName ? ` · מתוך שיחה עם ${personaName}` : ""}
      </p>
      <h1>{work.title}</h1>
      {work.insight && <p style={{ fontSize: "var(--fs-h3)", margin: "0 0 20px" }}><mark className="insight">{work.insight}</mark></p>}
      {voices.length > 1 && (
        <div style={{ display: "grid", gap: 8, margin: "0 0 18px" }} data-voices>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            {voices.map((p) => (
              <span key={p.id} style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 14 }}>
                <span style={{ width: 12, height: 12, borderRadius: "50%", background: personaColor(p) }} />{p.name}
              </span>
            ))}
          </div>
          <SpectrumScale personas={voices} compact />
        </div>
      )}
      <div style={{ display: "grid", gap: 14 }}>
        {(work.body || []).map((b, i) =>
          b.level === "ruling" ? (
            <Ruling key={i} block={b} onSave={onRule ? (text) => onRule(i, text) : null} />
          ) : b.level === "question" ? (
            <div key={i} style={{ marginTop: 8, paddingTop: 14, borderTop: "1px solid var(--rule)" }}>
              <p className="label">השאלה שנשארת פתוחה</p>
              <p style={{ fontSize: "var(--fs-h3)", margin: "4px 0 0", fontFamily: "var(--font-frank)", fontWeight: 300 }}>{b.text}</p>
            </div>
          ) : (
            <section key={i} className={`blk blk-${b.level}`} style={speaker(b) ? { borderColor: personaColor(speaker(b)) } : undefined}>
              <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap", marginBottom: 4 }}>
                {speaker(b) && <span title={speaker(b).name} style={{ width: 12, height: 12, borderRadius: "50%", background: personaColor(speaker(b)), alignSelf: "center" }} />}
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
                  <span className="label">{sources.get(b.source).role === "user" ? "ענת" : speaker(b)?.name || "המומחה"}</span>
                  <br />{short(sources.get(b.source).text, 420)}
                </blockquote>
              )}
            </section>
          )
        )}
      </div>
      <section data-illustration className="illus-row">
        <ImageFrame image={work.illustration?.image} onAttach={onAttach} />
        <Illustration work={work} onMake={onMake} />
      </section>
      <p className="label" style={{ marginTop: 24 }}>
        המקור היחיד של התוצר הוא השיחה. המומחה הוא דמות מדומה: "עובדה" כאן פירושה "כך נאמר בשיחה".
        {verdict && " הצעת ההכרעה נכתבה בידי מודל, והיא הופכת להכרעה רק אחרי אישור או עריכה."}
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
      setDraft(await buildDraft({ kind, session, msgs: session.msgs, personas: room.personas, derivedFrom }));
      setParams({});
    } catch (e) {
      setError(`התוצר לא נבנה: ${e.message}`);
    }
    setBusy("");
  }

  // a saved work is written whole: the fields that change, and the rest as they are
  async function persistWork(work, changes) {
    const { kind, title, insight, body, sources, session_id, persona_id, derived_from, illustration } = work;
    await api.entities.Output.update(work.id, { kind, title, insight, body, sources, session_id, persona_id, derived_from, illustration, ...changes });
    await queryClient.invalidateQueries({ queryKey: ["outputs"] });
  }

  // the ruling block of a saved verdict is written, or approved, by the person who decides
  async function rule(work, index, text) {
    const body = work.body.map((b, i) => (i === index ? { ...b, text, approved: true } : b));
    try {
      await persistWork(work, { body });
      setNote("ההכרעה נשמרה.");
    } catch (e) { setError(e.message); }
  }

  // one image prompt and one Hebrew sentence per work; a draft keeps them until it is added to the library
  async function illustrate(work) {
    setError(""); setNote("");
    try {
      const blocks = (work.body || []).filter((b) => b.level !== "question").map(({ heading, text }) => ({ heading, text: String(text || "").replace(/\*\*/g, "") }));
      const { sentence, prompt } = await api.integrations.Core.Illustrate({ title: work.title, insight: work.insight, blocks });
      const illustration = { ...(work.illustration || {}), sentence, prompt, at: new Date().toISOString() };
      if (draft) { setDraft({ ...draft, illustration }); return; }
      await persistWork(work, { illustration });
      setNote("פרומפט ההמחשה נשמר.");
    } catch (e) { setError(`ההמחשה לא נבנתה: ${e.message}`); }
  }

  // the picture for the frame: uploaded once, then kept with the work
  async function attachImage(work, file) {
    setError(""); setNote("");
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      const illustration = { ...(work.illustration || {}), image: file_url };
      if (draft) { setDraft({ ...draft, illustration }); return; }
      await persistWork(work, { illustration });
      setNote("התמונה נשמרה בתוצר.");
    } catch (e) { setError(`התמונה לא נשמרה: ${e.message}`); }
  }

  // "הורדת כל התוצרים": every saved work is rendered as its own A4 page, then the print dialog opens
  const [printingAll, setPrintingAll] = useState(false);
  useEffect(() => {
    if (!printingAll) return undefined;
    document.body.classList.add("printing-all");
    const done = () => { document.body.classList.remove("printing-all"); setPrintingAll(false); };
    window.addEventListener("afterprint", done);
    const t = setTimeout(() => window.print(), 150);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); document.body.classList.remove("printing-all"); };
  }, [printingAll]);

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

  // the debate page sends here with a debate to rule on
  const wanted = params.get("s");
  useEffect(() => { if (wanted && talks.some((t) => t.id === wanted)) setSessionId(wanted); }, [wanted, talks]);

  const session = talks.find((t) => t.id === sessionId) || null;
  const next = shown && !draft && !isVerdict(shown) ? KINDS[(KINDS.findIndex((k) => k.id === shown.kind) + 1) % KINDS.length] : null;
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
            {session && isDebate(session) && (
              <button type="button" className="press press-main btn" data-verdict style={{ marginTop: 8, width: "100%", justifyContent: "center" }} disabled={!!busy} onClick={() => compose("verdict", session)}>
                <IconArticle style={{ width: 18 }} />{busy === "verdict" ? "נבנית..." : "כתבה מכריעה על העימות"}
              </button>
            )}
            {!session && talks.length > 0 && <p className="label" style={{ marginTop: 6 }}>קודם בוחרים שיחה.</p>}
          </div>

          {error && <p role="alert" style={{ color: "#A32D2D", margin: 0, fontSize: 14 }}>{error}</p>}
          {note && <p role="status" style={{ color: "#085041", margin: 0, fontSize: 14 }}>{note}</p>}

          <div>
            <p className="label">הספרייה · {KINDS.map((k) => `${k.name} ${counts[k.id]}`).join(" · ")}</p>
            <button type="button" className="press btn" data-print-all style={{ marginTop: 6, width: "100%", justifyContent: "center" }}
              disabled={!saved.length || printingAll} onClick={() => setPrintingAll(true)}>
              <IconPrint style={{ width: 18 }} />{printingAll ? "מכין..." : `הורדת כל התוצרים (${saved.length}), דף A4 לכל תוצר`}
            </button>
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
              <Board work={shown} personaName={personaName(shown.persona_id)} personas={room.personas} onRule={draft ? null : (i, text) => rule(shown, i, text)} onMake={() => illustrate(shown)} onAttach={(file) => attachImage(shown, file)} />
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
      {printingAll && createPortal(
        <div className="print-all" data-print-all-sheets>
          {saved.map((o) => (
            <Board key={o.id} work={o} personaName={personaName(o.persona_id)} personas={room.personas} onRule={null} onMake={null} />
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
