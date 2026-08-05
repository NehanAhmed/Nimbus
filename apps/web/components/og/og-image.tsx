import { ImageResponse } from "@vercel/og";
import { loadOgFonts } from "./fonts";

const PAPER = "#f6f5f4";
const INK = "#1a1a1a";
const MUTED = "#615d59";
const PRIMARY = "#0075de";
const HAIRLINE = "#e6e6e6";

const STICKER_DOTS = ["#62aef0", "#d6b6f6", "#ff64c8", "#2a9d99", "#1aae39", "#dd5b00"];

type KanbanCard = {
  title: string;
  chip: string;
  chipColor: string;
};

type KanbanColumn = {
  name: string;
  dot: string;
  cards: KanbanCard[];
};

const KANBAN: KanbanColumn[] = [
  {
    name: "Todo",
    dot: "#62aef0",
    cards: [
      { title: "Write spec", chip: "Design", chipColor: "#62aef0" },
      { title: "Scaffold repo", chip: "Backend", chipColor: "#d6b6f6" },
    ],
  },
  {
    name: "In progress",
    dot: "#dd5b00",
    cards: [
      { title: "Auth middleware", chip: "API", chipColor: "#dd5b00" },
      { title: "Board UI", chip: "Frontend", chipColor: "#ff64c8" },
    ],
  },
  {
    name: "Done",
    dot: "#1aae39",
    cards: [
      { title: "Design tokens", chip: "Design", chipColor: "#1aae39" },
      { title: "Landing page", chip: "Marketing", chipColor: "#2a9d99" },
    ],
  },
];

export type NimbusOgProps = {
  badge?: string;
  headline: string[];
  sub: string[];
  wordmark?: string;
};

function KanbanMockup() {
  return (
    <div style={{ display: "flex", gap: 14 }}>
      {KANBAN.map((column) => (
        <div
          key={column.name}
          style={{
            width: 150,
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#ffffff",
            border: `1px solid ${HAIRLINE}`,
            borderRadius: 12,
            padding: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: column.dot }} />
            <span style={{ fontSize: 15, fontWeight: 600, color: INK, fontFamily: "Outfit" }}>
              {column.name}
            </span>
          </div>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
            {column.cards.map((card) => (
              <div
                key={card.title}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  backgroundColor: PAPER,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: 8,
                  padding: "10px 12px",
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600, color: INK, fontFamily: "Outfit" }}>
                  {card.title}
                </span>
                <span
                  style={{
                    alignSelf: "flex-start",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "#ffffff",
                    backgroundColor: card.chipColor,
                    borderRadius: 999,
                    padding: "2px 8px",
                    fontFamily: "Outfit",
                  }}
                >
                  {card.chip}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export async function renderNimbusOg({
  badge = "REALTIME KANBAN",
  headline,
  sub,
  wordmark = "nimbus",
}: NimbusOgProps) {
  const fonts = await loadOgFonts();

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        backgroundColor: PAPER,
        padding: "0 80px",
      }}
    >
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            backgroundColor: "#ffffff",
            border: `1px solid ${HAIRLINE}`,
            borderRadius: 22,
            padding: "10px 22px",
          }}
        >
          <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: "2.5px", color: PRIMARY, fontFamily: "Outfit" }}>
            {badge}
          </span>
        </div>

        <div style={{ marginTop: 28, display: "flex", flexDirection: "column" }}>
          {headline.map((line) => (
            <span
              key={line}
              style={{ fontSize: 64, fontWeight: 800, letterSpacing: "-2px", color: INK, lineHeight: 1.12, fontFamily: "Outfit" }}
            >
              {line}
            </span>
          ))}
        </div>

        <div style={{ marginTop: 22, display: "flex", flexDirection: "column" }}>
          {sub.map((line) => (
            <span
              key={line}
              style={{ fontSize: 26, fontWeight: 400, color: MUTED, lineHeight: 1.45, fontFamily: "Outfit" }}
            >
              {line}
            </span>
          ))}
        </div>

        <div style={{ marginTop: 34, display: "flex", alignItems: "center" }}>
          <span style={{ fontSize: 32, color: INK, fontFamily: "McLaren" }}>{wordmark}</span>
          <div style={{ marginLeft: 24, display: "flex", gap: 8 }}>
            {STICKER_DOTS.map((color) => (
              <div key={color} style={{ width: 14, height: 14, borderRadius: 999, backgroundColor: color }} />
            ))}
          </div>
        </div>
      </div>

      <KanbanMockup />
    </div>,
    {
      width: 1200,
      height: 630,
      fonts,
    }
  );
}

export function wrapLines(text: string, maxLines: number, maxChars: number): string[] {
  const limit = maxLines * maxChars;
  const cut = text.length <= limit ? text : text.slice(0, limit).replace(/\s+\S*$/, "");
  const words = cut.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}
