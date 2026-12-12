import "server-only";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

// Link previews are drawn without CSS, so the tokens are repeated here.
const COLOR = { background: "#0a0a0f", accent: "#ffc53d", muted: "#8a8a99" };
export const OG_SIZE = { width: 1200, height: 630 };

type PreviewCard = { title: string; artistName: string; color: string };

/** The picture that chats and social networks show for a link. */
export function renderPreview({
  title,
  text,
  cards,
}: {
  title: string;
  text: string;
  cards: PreviewCard[];
}): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        padding: 72,
        background: COLOR.background,
        color: "#fff",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 470 }}>
        <div style={{ display: "flex", fontSize: 44 }}>
          Fan<span style={{ color: COLOR.accent }}>Deck</span>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 56,
            fontSize: 68,
            lineHeight: 1.1,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 34,
            color: COLOR.muted,
          }}
        >
          {text}
        </div>
      </div>
      <div style={{ display: "flex" }}>
        {cards.map((card, i) => (
          <Card key={card.title} {...card} isFirst={i === 0} />
        ))}
      </div>
    </div>,
    OG_SIZE,
  );
}

function Card({
  title,
  artistName,
  color,
  isFirst,
}: PreviewCard & { isFirst: boolean }): ReactNode {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        width: 220,
        height: 308,
        marginLeft: isFirst ? 0 : -44,
        padding: 22,
        borderRadius: 24,
        border: `6px solid ${COLOR.background}`,
        background: color,
        color: COLOR.background,
      }}
    >
      <div style={{ display: "flex", fontSize: 18 }}>{artistName}</div>
      <div
        style={{ display: "flex", marginTop: 4, fontSize: 24, lineHeight: 1.1 }}
      >
        {title}
      </div>
    </div>
  );
}
