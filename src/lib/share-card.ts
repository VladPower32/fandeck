import { RARITY_STYLE } from "@/components/game-card";
import type { CardLook } from "@/lib/types";

export type ShareableCard = {
  title: string;
  artistName: string;
  color: string;
  rarity: CardLook;
  serial: number;
  maxSupply: number | null;
};

const WIDTH = 1080;
const HEIGHT = 1350;
const CARD = { x: 230, y: 250, width: 620, height: 868 };
const FRAME = 22;
const INK = "#111318"; // on the poster

/** The artist's colour, dark enough for white text. */
function darken(hex: string) {
  const channels = [1, 3, 5].map((i) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.4),
  );
  return `rgb(${channels.join(" ")})`;
}

/** The card's drawing as an image, copied from the SVG that is already on the page. */
async function loadArt(svg: SVGSVGElement, width: number, height: number) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));
  copy.setAttribute("font-family", "sans-serif");
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: "image/svg+xml",
    }),
  );
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Draws a picture for social media: the card on a poster in the artist's colour. */
async function drawCard(card: ShareableCard, svg: SVGSVGElement | null) {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(name).trim();
  const display = token("--font-shoulders") || "sans-serif";
  const sans = token("--font-instrument") || "sans-serif";
  const rarityColor = token(`--color-rarity-${card.rarity}`);
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;

  function write(
    text: string,
    x: number,
    y: number,
    style: {
      size: number;
      color: string;
      weight?: number;
      family?: string;
      maxWidth?: number;
    },
  ) {
    const { size, color, weight = 900, family = display, maxWidth } = style;
    context.font = `${weight} ${size}px ${family}`;
    if (maxWidth) {
      const width = context.measureText(text).width;
      if (width > maxWidth) {
        context.font = `${weight} ${Math.floor((size * maxWidth) / width)}px ${family}`;
      }
    }
    context.fillStyle = color;
    context.fillText(text, x, y);
  }

  context.fillStyle = card.color;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "rgb(255 255 255 / 22%)"; // keeps ink readable on dark colours
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.textAlign = "center";
  write("Am prins un card", WIDTH / 2, 84, { size: 54, color: INK });
  write(`${RARITY_STYLE[card.rarity].label}!`, WIDTH / 2, 208, {
    size: 116,
    color: INK,
  });

  // Frame
  const { x, y, width, height } = CARD;
  const frame = context.createLinearGradient(x, y, x + width, y + height);
  frame.addColorStop(0, "#fff");
  frame.addColorStop(0.3, rarityColor);
  frame.addColorStop(1, rarityColor);
  context.save();
  context.shadowColor = "rgb(17 19 24 / 55%)";
  context.shadowBlur = 50;
  context.shadowOffsetY = 24;
  context.fillStyle = frame;
  context.beginPath();
  context.roundRect(x, y, width, height, 56);
  context.fill();
  context.restore();

  // Face
  const face = {
    x: x + FRAME,
    y: y + FRAME,
    width: width - FRAME * 2,
    height: height - FRAME * 2,
  };
  context.save();
  context.beginPath();
  context.roundRect(face.x, face.y, face.width, face.height, 38);
  context.clip();
  context.fillStyle = card.color;
  context.fillRect(face.x, face.y, face.width, face.height);
  if (svg) {
    const art = await loadArt(svg, face.width, face.height);
    context.drawImage(art, face.x, face.y, face.width, face.height);
  }
  const shade = context.createLinearGradient(
    0,
    face.y + face.height,
    0,
    face.y,
  );
  shade.addColorStop(0.14, darken(card.color));
  shade.addColorStop(0.5, "transparent");
  context.fillStyle = shade;
  context.fillRect(face.x, face.y, face.width, face.height);

  const inset = 34;
  const bottom = face.y + face.height;
  context.textAlign = "left";
  write(card.artistName, face.x + inset, bottom - 158, {
    size: 34,
    weight: 500,
    family: sans,
    color: "#fffc",
  });
  write(card.title, face.x + inset, bottom - 92, {
    size: 62,
    color: "#fff",
    maxWidth: face.width - inset * 2,
  });
  context.textAlign = "right";
  write(
    `#${card.serial}/${card.maxSupply ?? "∞"}`,
    face.x + face.width - inset,
    bottom - 34,
    { size: 34, weight: 600, family: sans, color: "#fff" },
  );
  context.restore();

  context.textAlign = "center";
  write("FanDeck", WIDTH / 2, 1230, { size: 72, color: INK });
  write(window.location.host, WIDTH / 2, 1285, {
    size: 30,
    weight: 500,
    family: sans,
    color: INK,
  });

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No image"))),
      "image/png",
    ),
  );
}

/** Opens the share sheet with the picture, or downloads it where that is missing. */
export async function shareCard(
  card: ShareableCard,
  svg: SVGSVGElement | null,
): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await drawCard(card, svg);
  const file = new File([blob], "fandeck-card.png", { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        text: `Am prins ${card.title} de la ${card.artistName} pe FanDeck! ${window.location.origin}`,
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
      // Refused, for example on some desktops: download it instead.
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}
