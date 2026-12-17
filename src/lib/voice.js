// הקלטה ותמלול לכל שדה כתיבה. Web Speech API בעברית, התמלול נכנס לשדה תוך כדי דיבור.
// מבוסס על הרכיב המשותף voice.js, עם כתיבה דרך ה-setter המקורי כדי ש-React יקבל את השינוי.
const Rec = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

let active = null; // הקלטה אחת בכל רגע

function setValue(field, value) {
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

export function attachVoice(field, { lang = "he-IL" } = {}) {
  if (!field || field.dataset.voice) return;
  field.dataset.voice = "1";
  const wrap = document.createElement("div");
  wrap.className = "voice";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "press voice-btn";
  btn.setAttribute("aria-pressed", "false");
  btn.innerHTML = '<span class="voice-dot" aria-hidden="true"></span><span class="voice-t">הקלטה</span>';
  const note = document.createElement("span");
  note.className = "voice-note";
  note.setAttribute("aria-live", "polite");
  wrap.append(btn, note);
  // The button sits under the field's own row, so it never squeezes a send button.
  const row = field.closest("[data-voice-row]") || field;
  row.after(wrap);

  if (!Rec) {
    btn.title = "הדפדפן הזה לא מתמלל";
    btn.addEventListener("click", () => {
      note.textContent = "הדפדפן הזה לא מתמלל. אפשר ללחוץ על המיקרופון במקלדת של הטלפון ולהכתיב.";
    });
    return;
  }

  let rec = null;
  let base = "";
  const stop = () => rec && rec.stop();
  const set = (on) => {
    btn.setAttribute("aria-pressed", String(on));
    btn.querySelector(".voice-t").textContent = on ? "עצירה" : "הקלטה";
    note.textContent = on ? "מקליטה ומתמללת. לחיצה נוספת עוצרת." : "";
  };
  btn.addEventListener("click", () => {
    if (rec) return stop();
    if (active) active();
    rec = new Rec();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    base = field.value ? field.value.replace(/\s*$/, " ") : "";
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setValue(field, (base + text).replace(/\s+/g, " ").trimStart());
    };
    rec.onerror = (e) => {
      note.textContent = e.error === "not-allowed" ? "אין הרשאה למיקרופון. אפשר לאשר בסרגל הכתובת של הדפדפן." : "התמלול נעצר. אפשר לנסות שוב.";
    };
    rec.onend = () => { rec = null; active = null; set(false); };
    active = stop;
    try { rec.start(); set(true); } catch { rec = null; note.textContent = "לא הצלחתי להפעיל הקלטה. אפשר לנסות שוב."; }
  });
}

const FIELDS = 'textarea, input[type="text"], input:not([type])';

/** Every writing field on the page gets a record button, also fields that appear later. */
export function voiceEverywhere(root = document.body) {
  const scan = (node) => {
    if (!(node instanceof Element)) return;
    const list = node.matches(FIELDS) ? [node] : node.querySelectorAll(FIELDS);
    list.forEach((f) => { if (!f.closest("[data-no-voice]") && !f.readOnly) attachVoice(f); });
  };
  scan(root);
  const mo = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(scan)));
  mo.observe(root, { childList: true, subtree: true });
  return () => mo.disconnect();
}
