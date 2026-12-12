import "server-only";
import { cache } from "react";
import { getVisitorId } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Artist, Card, Reward } from "@/lib/types";

/**
 * What the page behind an artist's link shows. Uses the admin client, since visitors may
 * be signed out. Null for an unknown link and before supabase/upgrade.sql.
 */
export const getArtistPage = cache(async (slug: string) => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const supabase = createAdminClient();
  const { data: artist } = await supabase
    .from("artists")
    .select("id, name, color")
    .eq("slug", slug)
    .maybeSingle<Artist>();
  if (!artist) return null;

  const [card, rewards] = await Promise.all([
    supabase
      .from("cards")
      .select("id, title, max_supply, minted")
      .eq("artist_id", artist.id)
      .eq("special", "link")
      .maybeSingle<
        Pick<Card, "id" | "title" | "max_supply"> & { minted: number }
      >(),
    supabase
      .from("rewards")
      .select("id, title, requires_concerts")
      .eq("artist_id", artist.id)
      .gt("requires_concerts", 0)
      .order("requires_concerts")
      .overrideTypes<
        (Pick<Reward, "id" | "title"> & { requires_concerts: number })[],
        { merge: false }
      >(),
  ]);
  if (card.error || rewards.error) throw new Error("Reading an artist failed");
  return { artist, card: card.data, rewards: rewards.data };
});

/** The visitor's copy of the card: its serial, null without one, undefined for a guest. */
export async function getVisitorSerial(cardId: string) {
  const userId = await getVisitorId();
  if (!userId) return undefined;
  const { data, error } = await createAdminClient()
    .from("user_cards")
    .select("serial")
    .eq("user_id", userId)
    .eq("card_id", cardId)
    .maybeSingle<{ serial: number }>();
  if (error) throw new Error(error.message);
  return data?.serial ?? null;
}
