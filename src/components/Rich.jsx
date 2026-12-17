// Distilled text: **term** is shown as a marker, and the first line can lead.
export default function Rich({ text = "", lead = false, className = "" }) {
  const lines = String(text).split(/\n+/).filter(Boolean);
  const render = (line) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <mark key={i}>{part.slice(2, -2)}</mark> : part
    );
  return (
    <div className={`rich ${className}`}>
      {lines.map((line, i) => (
        <p key={i} className={lead && i === 0 ? "text-lg font-normal" : ""} style={{ margin: i ? "6px 0 0" : 0 }}>
          {render(line)}
        </p>
      ))}
    </div>
  );
}
