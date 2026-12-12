import { getArtistPage } from "@/lib/artist-page";
import { OG_SIZE, renderPreview } from "@/lib/og";

export const alt = "Un card special cu artistul, pe FanDeck";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const page = await getArtistPage((await params).slug);
  if (!page?.card) return new Response(null, { status: 404 });
  const { name, color } = page.artist;
  return renderPreview({
    title: name,
    text: "Ia un card special, gratuit.",
    cards: [{ title: page.card.title, artistName: name, color }],
  });
}
