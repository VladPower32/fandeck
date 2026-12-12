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

/** Draws a picture for social media: the card on a dark stage, with a headline. */
async function drawCard(card: ShareableCard, svg: SVGSVGElement | null) {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(name).trim();
  const display = token("--font-bricolage") || "sans-serif";
  const sans = token("--font-inter") || "sans-serif";
  const background = token("--color-background");
  const accent = token("--color-accent");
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
    const { size, color, weight = 800, family = display, maxWidth } = style;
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

  function fillGlow(
    x: number,
    y: number,
    radius: number,
    color: string,
    alpha: number,
  ) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    context.globalAlpha = alpha;
    context.fillStyle = gradient;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.globalAlpha = 1;
  }

  context.fillStyle = background;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  fillGlow(WIDTH / 2, 680, 800, rarityColor, 0.55);
  fillGlow(WIDTH / 2, 0, 700, card.color, 0.4);

  context.textAlign = "center";
  write("Am prins un card", WIDTH / 2, 110, { size: 54, color: "#fff" });
  write(`${RARITY_STYLE[card.rarity].label}!`, WIDTH / 2, 205, {
    size: 108,
    color: rarityColor,
  });

  // Frame
  const { x, y, width, height } = CARD;
  const frame = context.createLinearGradient(x, y, x + width, y + height);
  frame.addColorStop(0, "#fff");
  frame.addColorStop(0.3, rarityColor);
  frame.addColorStop(0.75, background);
  frame.addColorStop(1, rarityColor);
  context.save();
  context.shadowColor = rarityColor;
  context.shadowBlur = 90;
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
  shade.addColorStop(0.12, background);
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
  write("FanDeck", WIDTH / 2, 1230, { size: 64, color: accent });
  write(window.location.host, WIDTH / 2, 1285, {
    size: 30,
    weight: 500,
    family: sans,
    color: "#fffb",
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
