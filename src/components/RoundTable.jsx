// The room as one drawing: every expert is a seat around the table, a seat grows with the
// amount of conversation, and a line crosses the table for every pair that can be confronted.
// Built from the data, so the cover of the app changes as the room does.
import { useMemo } from "react";
import { bySpectrum, personaColor } from "@/lib/spectrum";

const W = 860;
const H = 600;

/** A name never runs out of the drawing: it breaks into two short lines at a word. */
function twoLines(name) {
  const words = String(name).trim().split(/\s+/);
  if (words.length < 2 || name.length <= 12) return [name];
  let best = 1;
  for (let i = 1; i < words.length; i++)
    if (Math.abs(words.slice(0, i).join(" ").length - name.length / 2) < Math.abs(words.slice(0, best).join(" ").length - name.length / 2)) best = i;
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")].map((l) => (l.length > 16 ? l.slice(0, 15) : l));
}

export default function RoundTable({ personas = [], weights = new Map(), labels = true }) {
  const seats = useMemo(() => {
    const list = bySpectrum(personas).slice(0, 12); // the table reads as a wheel, from the physical to the spiritual
    const n = Math.max(list.length, 3);
    const max = Math.max(1, ...list.map((p) => weights.get(p.id) || 0));
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const p = list[i];
      const w = p ? (weights.get(p.id) || 0) / max : 0;
      return {
        key: p?.id || `empty-${i}`,
        name: p?.name || "",
        color: p ? personaColor(p) : "#fff",
        empty: !p,
        x: W / 2 + Math.cos(a) * 250,
        y: H / 2 + Math.sin(a) * 190,
        lx: W / 2 + Math.cos(a) * 335,
        ly: H / 2 + Math.sin(a) * 246,
        r: 9 + w * 15,
        lead: w === 1 && max > 0 && !!p,
      };
    });
  }, [personas, weights]);

  const chords = [];
  for (let i = 0; i < seats.length; i++)
    for (let j = i + 1; j < seats.length; j++)
      if (!seats[i].empty && !seats[j].empty && j - i > 1 && !(i === 0 && j === seats.length - 1)) chords.push([seats[i], seats[j]]);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img"
      aria-label={`שולחן עגול עם ${personas.length} מומחים`} style={{ background: "#fff", width: "100%", height: "100%", display: "block" }}>
      <style>{`
        .rt-chord { stroke: #1A1A18; stroke-width: 1; opacity: .16; stroke-dasharray: 640; stroke-dashoffset: 640; animation: rt-draw 2.4s ease forwards; }
        .rt-seat { transform-box: fill-box; transform-origin: center; animation: rt-pop .7s cubic-bezier(.2,.7,.2,1) both; }
        .rt-q { transform-box: fill-box; transform-origin: center; animation: rt-breathe 4s ease-in-out infinite; }
        @keyframes rt-draw { to { stroke-dashoffset: 0; } }
        @keyframes rt-pop { from { transform: scale(0); opacity: 0; } }
        @keyframes rt-breathe { 50% { transform: scale(1.5); opacity: .55; } }
        @media (prefers-reduced-motion: reduce) { .rt-chord, .rt-seat, .rt-q { animation: none; stroke-dashoffset: 0; } }
      `}</style>
      <ellipse cx={W / 2} cy={H / 2} rx="250" ry="190" fill="none" stroke="#1A1A18" strokeWidth="1.75" />
      <ellipse cx={W / 2} cy={H / 2} rx="236" ry="178" fill="none" stroke="#E5E4E0" strokeWidth="1" />
      {chords.map(([a, b], i) => (
        <line key={i} className="rt-chord" x1={a.x} y1={a.y} x2={b.x} y2={b.y} style={{ animationDelay: `${0.5 + i * 0.07}s` }} />
      ))}
      {seats.filter((s) => !s.empty).map((s, i) => (
        <line key={s.key} className="rt-chord" x1={s.x} y1={s.y} x2={W / 2} y2={H / 2}
          style={{ stroke: s.color, opacity: 0.6, animationDelay: `${0.2 + i * 0.1}s` }} />
      ))}
      <circle className="rt-q" cx={W / 2} cy={H / 2} r="9" fill="#1A1A18" />
      {seats.map((s, i) => (
        <g key={s.key}>
          <circle className="rt-seat" cx={s.x} cy={s.y} r={s.r} style={{ animationDelay: `${i * 0.08}s` }}
            fill={s.color} stroke={s.empty ? "#b9b8b2" : s.lead ? "#1A1A18" : "none"} strokeWidth={s.lead ? 2.5 : 1} strokeDasharray={s.empty ? "3 3" : undefined} />
          {labels && s.name && (
            <text x={s.lx} y={s.ly} textAnchor="middle" fontSize="16"
              fontFamily="'IBM Plex Sans Hebrew', sans-serif" fontWeight="400" fill="#1A1A18" direction="rtl">
              {twoLines(s.name).map((line, k, all) => (
                <tspan key={k} x={s.lx} dy={k === 0 ? (all.length > 1 ? "-0.3em" : "0.35em") : "1.2em"}>{line}</tspan>
              ))}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
