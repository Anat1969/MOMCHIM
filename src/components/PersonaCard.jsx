import { Link } from "react-router-dom";
import { IconChat, IconEdit } from "./icons";
import { personaColor, spectrumOf, spectrumWord } from "@/lib/spectrum";

const rtf = new Intl.RelativeTimeFormat("he", { numeric: "auto" });
function ago(iso) {
  const days = Math.round((new Date(iso) - Date.now()) / 86400000);
  if (Math.abs(days) < 1) return "היום";
  if (Math.abs(days) < 30) return rtf.format(days, "day");
  return rtf.format(Math.round(days / 30), "month");
}

/** One expert: who, what for, and how much has been asked. The bar is the share of the room's talk. */
export default function PersonaCard({ persona, count = 0, share = 0, index = 0 }) {
  const color = personaColor(persona);
  return (
    <article className="press rise" data-persona-color={color} style={{ borderTop: `4px solid ${color}`, animationDelay: `${index * 40}ms`, display: "grid", gridTemplateRows: "auto 1fr auto", gap: 8, padding: 16, cursor: "default", color: "var(--ink)" }}>
      <header>
        <h3 style={{ margin: 0, fontSize: "var(--fs-h3)", fontWeight: 500, lineHeight: 1.2 }}>{persona.name}</h3>
        <p style={{ margin: "2px 0 0", fontSize: 14 }}>{persona.domain}</p>
        <p className="label" style={{ margin: "2px 0 0", color }}>{spectrumWord(spectrumOf(persona))}</p>
      </header>
      <p style={{ margin: 0, fontSize: 13, color: "var(--ink-soft)" }}>{persona.tone}</p>
      <footer style={{ display: "grid", gap: 8 }}>
        <div title={`${count} הודעות`} style={{ height: 3, background: "var(--rule-soft)" }}>
          <div style={{ height: "100%", width: `${Math.max(share * 100, count ? 4 : 0)}%`, background: color }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <span className="label">
            {count ? <><span className="num">{count}</span> הודעות{persona.last_active ? ` · ${ago(persona.last_active)}` : ""}</> : "עוד לא נשאל"}
          </span>
          <span style={{ display: "flex", gap: 6 }}>
            <Link to={`/persona/${persona.id}`} className="press btn" style={{ padding: "6px 10px" }} title="עריכת המומחה" aria-label={`עריכת ${persona.name}`}>
              <IconEdit style={{ width: 18 }} />
            </Link>
            <Link to={`/chat/${persona.id}`} className="press press-main btn" style={{ padding: "6px 14px" }}>
              <IconChat style={{ width: 18 }} />שיחה
            </Link>
          </span>
        </div>
      </footer>
    </article>
  );
}
