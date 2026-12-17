// פתיחה: פונה לרוח. למה ואיך, המספרים המחושבים, ומפת הדפים עם התפקיד של כל אחד.
import { Link } from "react-router-dom";
import { useRoom, roomStats } from "@/lib/room";
import { IconExperts, IconChat, IconDebate, IconWorks } from "@/components/icons";

const PAGES = [
  { to: "/experts", Icon: IconExperts, name: "מומחים", force: "שכל", text: "בונים דמות: תחום, טון, חוזקה ונקודה עיוורת." },
  { to: "/experts", Icon: IconChat, name: "שיחה", force: "שכל", text: "שואלים מומחה אחד, עם מסמך או בלעדיו." },
  { to: "/confrontation", Icon: IconDebate, name: "עימות", force: "שכל", text: "שאלה אחת לכמה מומחים, והפער ביניהם לצד זה." },
  { to: "/works", Icon: IconWorks, name: "יצירות", force: "יצר", text: "שיחה הופכת לכתבה, למאמר, למסה או ליצירה." },
];

const LEVELS = [
  { cls: "lvl-fact", name: "עובדה", text: "נאמרה בשיחה, עם הפניה להודעה." },
  { cls: "lvl-interpretation", name: "פרשנות", text: "קריאה של מה שנאמר." },
  { cls: "lvl-hypothesis", name: "השערה", text: "אפשר לבדוק, ועוד לא נבדק." },
  { cls: "lvl-imagination", name: "דמיון", text: "הומצא במכוון, ומסומן." },
];

function Stat({ value, label }) {
  return (
    <div>
      <div className="num" style={{ fontSize: "var(--fs-h1)", lineHeight: 1 }}>{value}</div>
      <div className="label" style={{ marginTop: 6 }}>{label}</div>
    </div>
  );
}

export default function Open() {
  const room = useRoom();
  const stats = roomStats(room);

  return (
    <div className="golden rise">
      <section>
        <p className="label">פתיחה · למה ואיך</p>
        <h1 style={{ fontSize: "var(--fs-h1)", fontWeight: 300, lineHeight: 1.08, margin: "6px 0 14px" }}>
          {room.isLoading ? "החדר נפתח" : <mark className="insight">{stats.insight}</mark>}
        </h1>
        {!room.isLoading && <p className="page-aim">מה זה לא מוכיח: {stats.caveat}</p>}
        {room.error && <p style={{ color: "#A32D2D" }}>הטעינה מהענן נכשלה: {room.error.message}</p>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16, margin: "28px 0" }}>
          <Stat value={room.personas.length} label="מומחים" />
          <Stat value={stats.questions} label="שאלות" />
          <Stat value={stats.debates} label="עימותים" />
          <Stat value={stats.outputs} label="יצירות" />
        </div>

        <div style={{ display: "grid", gap: 14, maxWidth: "62ch" }}>
          <p style={{ margin: 0 }}>
            <strong style={{ color: "#A32D2D" }}>הבעיה.</strong> יועץ אחד, וגם מודל אחד, נוטה <strong>להסכים</strong> איתך.
            <br />הסכמה נעימה, ואינה מלמדת דבר.
          </p>
          <p style={{ margin: 0 }}>
            <strong style={{ color: "#1D9E75" }}>הפתרון.</strong> חדר של דמויות, לכל אחת <strong>חוזקה ונקודה עיוורת</strong> משלה.
            <br />אותה שאלה נשאלת פעם אחת, והתשובות מונחות זו לצד זו.
          </p>
          <p style={{ margin: 0 }}>
            <mark className="insight">התובנה נמצאת בפער שבין התשובות, לא באף אחת מהן.</mark>
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 24 }}>
          <Link to="/confrontation" className="press press-main btn"><IconDebate style={{ width: 18 }} />שאלה לכמה מומחים</Link>
          <Link to="/persona/new" className="press btn"><IconExperts style={{ width: 18 }} />מומחה חדש</Link>
        </div>
      </section>

      <aside style={{ display: "grid", gap: 20 }}>
        <div>
          <p className="label">כל דף והתפקיד שלו</p>
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            {PAGES.map(({ to, Icon, name, force, text }) => (
              <Link key={name} to={to} className="press" style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr) auto", gap: 12, alignItems: "center", padding: "10px 14px", textDecoration: "none" }}>
                <Icon style={{ width: 24, color: "#7a1f2b" }} />
                <span>
                  <strong style={{ color: "#1A1A18", fontFamily: "var(--font-frank)", fontWeight: 500 }}>{name}</strong>
                  <span style={{ display: "block", fontSize: 14 }}>{text}</span>
                </span>
                <span className="label">{force}</span>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <p className="label">אמון · איך קוראים תשובה</p>
          <p style={{ margin: "6px 0 10px", fontSize: 14 }}>
            המומחים הם <strong>דמויות מדומות</strong>. תשובה שלהם היא פרשנות, לא עובדה, עד שבדקת אותה במקור.
            <br />בכל תוצר, כל פסקה מסומנת באחת מארבע רמות:
          </p>
          <div style={{ display: "grid", gap: 6 }}>
            {LEVELS.map((l) => (
              <div key={l.name} style={{ display: "grid", gridTemplateColumns: "76px minmax(0,1fr)", gap: 10, alignItems: "center", fontSize: 14 }}>
                <span className={`lvl ${l.cls}`}>{l.name}</span>
                <span>{l.text}</span>
              </div>
            ))}
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 13, color: "var(--ink-soft)" }}>
            התשובות נכתבות במודל חינמי. לא מזינים פרטים אישיים או מידע חסוי.
          </p>
        </div>
      </aside>
    </div>
  );
}
