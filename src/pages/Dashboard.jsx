// מומחים: כלי. מי בחדר, כמה נשאל כל אחד, ומי עוד שותק.
import { Link } from "react-router-dom";
import PersonaCard from "../components/PersonaCard";
import { useRoom, roomStats } from "@/lib/room";
import { IconPlus, IconDebate } from "@/components/icons";
import SpectrumScale from "@/components/SpectrumScale";
import { bySpectrum } from "@/lib/spectrum";

export default function Dashboard() {
  const room = useRoom();
  const stats = roomStats(room);
  const total = Math.max(1, [...stats.byPersona.values()].reduce((a, b) => a + b, 0));
  const personas = bySpectrum(room.personas);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 18 }}>
        <div>
          <h1 className="page-title">
            {personas.length ? <><span className="num">{personas.length}</span> מומחים בחדר</> : "החדר עוד ריק"}
          </h1>
          <p className="page-aim">
            {personas.length
              ? stats.silent.length
                ? <>בוחרים מומחה ושואלים. <strong>{stats.silent.length}</strong> מהם עוד לא נשאלו.</>
                : "בוחרים מומחה ושואלים. כולם כבר נשאלו לפחות פעם אחת."
              : "בונים מומחה ראשון: שם, תחום וטון, והוא מוכן לשיחה."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {personas.length > 1 && (
            <Link to="/confrontation" className="press btn"><IconDebate style={{ width: 18 }} />עימות</Link>
          )}
          <Link to="/persona/new" className="press press-main btn"><IconPlus style={{ width: 18 }} />מומחה חדש</Link>
        </div>
      </div>

      {personas.length > 1 && <div style={{ marginBottom: 16 }}><SpectrumScale personas={personas} /></div>}

      {room.error && <p style={{ color: "#A32D2D" }}>הטעינה מהענן נכשלה: {room.error.message}</p>}

      {room.isLoading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 14 }}>
          {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="animate-pulse" style={{ height: 150, background: "var(--rule-soft)" }} />)}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 14 }}>
          {personas.map((p, i) => (
            <PersonaCard key={p.id} persona={p} index={i} count={stats.byPersona.get(p.id) || 0} share={(stats.byPersona.get(p.id) || 0) / total} />
          ))}
        </div>
      )}
    </div>
  );
}
