import { count } from "@/lib/format";
import { OG_SIZE, renderPreview } from "@/lib/og";
import { getPublicCollection } from "@/lib/public-collection";

export const alt = "O colecție FanDeck";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const collection = await getPublicCollection((await params).code);
  if (!collection) return new Response(null, { status: 404 });
  return renderPreview({
    title: collection.username,
    text: `${collection.ownedCount} din ${count(collection.totalCount, "card", "carduri")}`,
    cards: collection.best.slice(0, 3).reverse(), // the rarest on top
  });
}
