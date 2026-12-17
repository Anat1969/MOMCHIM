import { spectrumOf, spectrumColor, SPECTRUM_GRADIENT } from "@/lib/spectrum";

/** The legend of the room's colour: one line from the physical to the spiritual, each expert a mark on it. */
export default function SpectrumScale({ personas = [], compact = false }) {
  return (
    <div data-spectrum-scale style={{ display: "grid", gap: 4 }}>
      <div style={{ position: "relative", height: compact ? 6 : 10, background: SPECTRUM_GRADIENT }}>
        {personas.map((p) => (
          <span key={p.id} title={p.name} style={{ position: "absolute", top: compact ? -3 : -4, insetInlineStart: `calc(${spectrumOf(p)}% - 1px)`, width: 2, height: compact ? 12 : 18, background: "var(--ink)" }} />
        ))}
      </div>
      <div className="label" style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: spectrumColor(0) }}>פיזי</span>
        {!compact && <span>צבע המומחה: המקום של המקצוע בין החומר לרוח</span>}
        <span style={{ color: spectrumColor(100) }}>רוחני</span>
      </div>
    </div>
  );
}
