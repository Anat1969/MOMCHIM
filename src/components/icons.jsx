// One line-icon language: a single stroke of 1.75, 24×24, in the current colour.
// An icon on a button is its own legend, so these are never repeated in a key.
const S = ({ children, ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    {children}
  </svg>
);

/** The app mark: a round table and its seats. No text. */
export const TableMark = (p) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <circle cx="16" cy="16" r="7.5" fill="none" stroke="#1A1A18" strokeWidth="1.75" />
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      return <circle key={i} cx={16 + Math.cos(a) * 12.5} cy={16 + Math.sin(a) * 12.5} r={i === 0 ? 2.6 : 2} fill={i === 0 ? "#7a1f2b" : "#1A1A18"} />;
    })}
  </svg>
);

export const IconOpen = (p) => <S {...p}><path d="M4 5.5c3-1.2 5.5-1 8 .8 2.5-1.8 5-2 8-.8v13c-3-1.2-5.5-1-8 .8-2.5-1.8-5-2-8-.8z" /><path d="M12 6.3v13" /></S>;
export const IconExperts = (p) => <S {...p}><circle cx="12" cy="12" r="4.2" /><circle cx="12" cy="3.6" r="1.4" /><circle cx="19.6" cy="9" r="1.4" /><circle cx="16.8" cy="19" r="1.4" /><circle cx="7.2" cy="19" r="1.4" /><circle cx="4.4" cy="9" r="1.4" /></S>;
export const IconDebate = (p) => <S {...p}><path d="M3.5 5h10v7h-6l-4 3z" /><path d="M20.5 10h-4" /><path d="M20.5 10v7l-3-2.5h-6v-2" /></S>;
export const IconWorks = (p) => <S {...p}><path d="M6 3.5h9l3.5 3.5v13.5H6z" /><path d="M14.5 3.5v4h4" /><path d="M9 12h6M9 15.5h6" /></S>;
export const IconChat = (p) => <S {...p}><path d="M4 5h16v11H10l-4.5 3.5V16H4z" /></S>;
export const IconEdit = (p) => <S {...p}><path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z" /><path d="M14 6.5l3.5 3.5" /></S>;
export const IconPlus = (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const IconPrint = (p) => <S {...p}><path d="M7 8V4h10v4" /><path d="M5 8h14v8h-2.5" /><path d="M7.5 16H5" /><path d="M7.5 13.5h9V20h-9z" /></S>;
export const IconShare = (p) => <S {...p}><circle cx="6" cy="12" r="2.2" /><circle cx="17.5" cy="6" r="2.2" /><circle cx="17.5" cy="18" r="2.2" /><path d="M8 11l7.5-4M8 13l7.5 4" /></S>;
export const IconSave = (p) => <S {...p}><path d="M5 4h11l3 3v13H5z" /><path d="M8 4v5h7V4" /><path d="M8 20v-6h8v6" /></S>;
export const IconTrash = (p) => <S {...p}><path d="M5 7h14" /><path d="M9.5 7V4.5h5V7" /><path d="M7 7l.800 12.5h8.4L17 7" /></S>;

// The four outputs, each by its mechanism of thought
export const IconReport = (p) => <S {...p}><path d="M4 5h16v14H4z" /><path d="M7.5 9h5v4h-5z" /><path d="M15 9h2M15 12h2M7.5 16h9.5" /></S>;
export const IconArticle = (p) => <S {...p}><path d="M12 4v16" /><path d="M5 7h14" /><path d="M5 7l-2.5 6h5z" /><path d="M19 7l-2.5 6h5z" /><path d="M8.5 20h7" /></S>;
export const IconEssay = (p) => <S {...p}><path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .600-1.5 1.2-1.5 2.4" /><path d="M12 17.5v.5" /><circle cx="12" cy="12" r="9" /></S>;
export const IconCreation = (p) => <S {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M18.5 16.5l.700 1.8 1.8.7-1.8.7-.700 1.8-.700-1.8-1.8-.700 1.8-.700z" /></S>;
