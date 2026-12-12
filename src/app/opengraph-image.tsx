import { OG_SIZE, renderPreview } from "@/lib/og";

export const alt = "FanDeck";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderPreview({
    title: "Strânge carduri cu artiștii tăi",
    text: "Primul pachet e gratuit.",
    cards: [
      { title: "Laser Verde", artistName: "Lumi", color: "#9B5DE5" },
      { title: "Blocul de Aur", artistName: "Dax Bloc", color: "#F77F00" },
      {
        title: "Supernova pe Scenă",
        artistName: "Nova Rece",
        color: "#4CC9F0",
      },
    ],
  });
}
