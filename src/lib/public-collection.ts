import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getLook, RARITIES, type Artist, type Card } from "@/lib/types";

const CARDS_SHOWN = 6;

/**
 * What anyone with the link may see of a fan: the username and the cards, the rarest
 * first. Uses the admin client, since visitors are signed out. Null for an unknown link.
 */
export const getPublicCollection = cache(async (code: string) => {
  if (!/^[0-9a-f]{12}$/.test(code)) return null;
  const supabase = createAdminClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("share_code", code)
    .maybeSingle<{ id: string; username: string }>();
  if (!profile) return null;

  const [owned, cards, artists] = await Promise.all([
    supabase
      .from("user_cards")
      .select("card_id, serial")
      .eq("user_id", profile.id)
      .order("serial")
      .overrideTypes<{ card_id: string; serial: number }[], { merge: false }>(),
    supabase
      .from("cards")
      .select("*") // special is missing until supabase/upgrade.sql has run
      .overrideTypes<Card[], { merge: false }>(),
    supabase
      .from("artists")
      .select("id, name, color")
      .overrideTypes<Artist[], { merge: false }>(),
  ]);
  if (owned.error || cards.error || artists.error) {
    throw new Error("Reading a public collection failed");
  }

  const mine = cards.data
    .flatMap((card) => {
      const copy = owned.data.find(({ card_id }) => card_id === card.id);
      const artist = artists.data.find(({ id }) => id === card.artist_id);
      if (!copy || !artist) return [];
      return {
        id: card.id,
        title: card.title,
        rarity: getLook(card),
        rank: RARITIES.indexOf(card.rarity),
        maxSupply: card.max_supply,
        serial: copy.serial,
        artistName: artist.name,
        color: artist.color,
      };
    })
    .sort((a, b) => b.rank - a.rank || a.serial - b.serial);
  return {
    username: profile.username,
    ownedCount: mine.length,
    totalCount: cards.data.length,
    best: mine.slice(0, CARDS_SHOWN),
  };
});
