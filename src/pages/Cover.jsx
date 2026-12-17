// כריכה: פונה לרגש. הרכיב המשותף <app-cover>, ורק התוכן והאמנות שייכים לאפליקציה.
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import RoundTable from "@/components/RoundTable";
import { useRoom, roomStats } from "@/lib/room";

export default function Cover() {
  const el = useRef(null);
  const navigate = useNavigate();
  const room = useRoom();
  const stats = roomStats(room);
  const n = room.personas.length;
  const sessions = room.sessions.length;

  const goal = n
    ? `${n} מומחים, ${stats.questions} שאלות ו-${sessions} שיחות: לשאול, לעמת, ולהפוך שיחה לתוצר.`
    : "לבנות מומחה ראשון, לשאול, לעמת, ולהפוך שיחה לתוצר.";

  useEffect(() => {
    if (!el.current) return;
    el.current.config = {
      name: "חדר המומחים",
      subtitle: "שאלה אחת, כמה מוחות",
      haiku: ["שאלה אחת מונחת", "קולות חולקים סביב השולחן", "בפער נולד רעיון"],
      vision: "לחשוב עם כמה מוחות, ולא עם הד אחד.",
      goal,
      open: { label: "פתיחה", href: "#/open" },
      video: null,
      share: { title: "חדר המומחים", text: "שאלה אחת, כמה מוחות: חדר של מומחים שחולקים זה על זה." },
      credit: "כל עיגול הוא מומחה. עיגול גדול יותר: יותר שיחה. הצבע: מקום המקצוע בין הפיזי לרוחני.",
      palette: { ink: "#1A1A18", paper: "#FFFFFF", accent: "#7a1f2b", marker: "#FFE45C" },
    };
  }, [goal]);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const onOpen = (e) => { e.preventDefault(); navigate("/open"); };
    node.addEventListener("cover-open", onOpen);
    return () => node.removeEventListener("cover-open", onOpen);
  }, [navigate]);

  return (
    <app-cover ref={el}>
      <div slot="art">
        <RoundTable personas={room.personas} weights={stats.byPersona} />
      </div>
    </app-cover>
  );
}
