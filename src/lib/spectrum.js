// The colour of an expert is information: where the profession stands between the physical (0)
// and the spiritual (100). Hue runs from earth red, through ochre, green and blue, to violet;
// tone lightens as the scale rises. One scale for the cover, the cards, the debate and the sheet.

const READINGS = [
  [10, /הנדס|קונסטרוק|חומר|בנייה|בינוי|תשתי|אנרגי|קיימות|גוף|ארגונומ|רפוא|תזונ|ספורט/],
  [32, /שמא|כלכל|עסק|פיננס|משפט|חוק|נדל|שיווק|ניהול|רגולצ/],
  [48, /אדריכל|תכנון|תב"ע|נוף|עירונ/],
  [62, /עיצוב|מעצב|חווי|מוצר|טכנולוג|דיגיטל/],
  [74, /סוציולוג|חבר|קהיל|חינוך|אנתרופולוג|תקשורת/],
  [84, /פסיכולוג|קוגניטיב|נפש|רגש|טיפול/],
  [94, /היסטור|פילוסופ|אמנ|ספרות|שיר|רוח|דת|תרבות|אתיק|מיתולוג/],
];

/** A first reading from the words of the domain, for an expert whose place was not set by hand. */
export function guessSpectrum(persona) {
  const text = `${persona?.domain || ""} ${persona?.name || ""}`;
  let best = null;
  for (const [value, pattern] of READINGS) {
    const at = text.search(pattern);
    if (at >= 0 && (best === null || at < best.at)) best = { value, at };
  }
  return best ? best.value : 50;
}

export const spectrumOf = (persona) =>
  Number.isFinite(persona?.spectrum) ? Math.min(100, Math.max(0, persona.spectrum)) : guessSpectrum(persona);

export function spectrumColor(value) {
  const t = Math.min(100, Math.max(0, value)) / 100;
  const hue = 12 + t * 266;
  const dip = Math.exp(-((hue - 62) ** 2) / 900); // yellow turns muddy when dark: lift it
  return `hsl(${Math.round(hue)} ${Math.round(62 - t * 14)}% ${Math.round(36 + t * 10 + dip * 6)}%)`;
}

export const personaColor = (persona) => spectrumColor(spectrumOf(persona));
export const bySpectrum = (personas) => [...personas].sort((a, b) => spectrumOf(a) - spectrumOf(b));

export const SPECTRUM_STOPS = [
  [0, "פיזי"], [25, "חומרי"], [50, "מתכנן"], [75, "חברתי"], [100, "רוחני"],
];
export const spectrumWord = (value) => SPECTRUM_STOPS.reduce((a, b) => (Math.abs(b[0] - value) < Math.abs(a[0] - value) ? b : a))[1];
export const SPECTRUM_GRADIENT = `linear-gradient(to left, ${[0, 10, 25, 40, 55, 70, 85, 100].map((v) => `${spectrumColor(v)} ${v}%`).join(", ")})`;
