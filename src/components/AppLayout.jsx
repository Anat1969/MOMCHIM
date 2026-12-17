import { Outlet, NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { onSaveState } from "@/api/client";
import { voiceEverywhere } from "@/lib/voice";
import { TableMark, IconOpen, IconExperts, IconDebate, IconWorks } from "./icons";

export const APP_NAME = "חדר המומחים";
const DEV_CHAT = "https://claude.ai/code/session_018qeN1BSUUu5fKqmBkP6hLr";

// Content navigation only. Every editing and system action lives inside the A&I logo button.
const TABS = [
  { to: "/open", label: "פתיחה", Icon: IconOpen },
  { to: "/experts", label: "מומחים", Icon: IconExperts, also: ["/persona", "/chat"] },
  { to: "/confrontation", label: "עימות", Icon: IconDebate },
  { to: "/works", label: "יצירות", Icon: IconWorks },
];

const hhmm = () => new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
const STATUS = { saving: "שומר בענן...", error: "לא נשמר, אפשר לנסות שוב" };

export default function AppLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const menu = useRef(null);
  const isCover = pathname === "/";

  useEffect(() => {
    const el = menu.current;
    if (!el) return;
    el.items = [{ label: "מומחה חדש", hint: "הוספה", onSelect: () => navigate("/persona/new") }];
  }, [navigate]);

  useEffect(
    () => onSaveState((state) => {
      if (menu.current) menu.current.status = state === "saved" ? `נשמר בענן ${hhmm()}` : STATUS[state] || "";
    }),
    []
  );

  useEffect(() => voiceEverywhere(document.body), []);

  return (
    <div dir="rtl" style={{ minHeight: "100dvh" }}>
      <header className="topbar">
        <div className="topbar-in">
          <Link to="/" className="brand" aria-label={`${APP_NAME}: לכריכה`}>
            <TableMark />
            <span>{APP_NAME}</span>
          </Link>
          <nav className="tabs" aria-label="ניווט">
            {TABS.map(({ to, label, Icon, also = [] }) => {
              const current = pathname === to || also.some((p) => pathname.startsWith(p));
              return (
                <NavLink key={to} to={to} className="tab" aria-current={current ? "page" : undefined} title={label}>
                  <Icon />
                  <span>{label}</span>
                </NavLink>
              );
            })}
          </nav>
          <ai-menu ref={menu} chat={DEV_CHAT}></ai-menu>
        </div>
      </header>
      <main className="app-main" style={isCover ? { paddingTop: 0, paddingBottom: 0 } : undefined}>
        <Outlet />
      </main>
      <div className="build-id" title="מזהה הגרסה">{__BUILD_ID__}</div>
    </div>
  );
}
