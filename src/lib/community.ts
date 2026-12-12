import "server-only";
import { getCollection, unwrap } from "@/lib/data";
import { getUserId } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Rarity } from "@/lib/types";

const OFFERS_SHOWN = 50;

/** A card as it appears in a trade. */
export type TradeCard = {
  id: string;
  title: string;
  rarity: Rarity;
  artistName: string;
  color: string;
  /** Copies the fan has. */
  owned: number;
  /** Copies the fan can give away. */
  spare: number;
};

export type TradeOffer = {
  id: string;
  username: string;
  given: TradeCard;
  wanted: TradeCard;
};

/**
 * Open offers and the fan's cards, or null while the database does not have
 * supabase/upgrade.sql. Uses the admin client, because offers belong to other fans;
 * only their username is passed on.
 */
export async function getTrades() {
  const userId = await getUserId();
  const supabase = createAdminClient();
  const [offersResult, collection] = await Promise.all([
    supabase
      .from("trade_offers")
      .select("id, user_id, card_id, wanted_card_id")
      .is("accepted_by", null)
      .order("created_at", { ascending: false })
      .overrideTypes<
        { id: string; user_id: string; card_id: string; wanted_card_id: string }[],
        { merge: false }
      >(),
    getCollection(),
  ]);
  if (offersResult.error) return null;
  const offers = offersResult.data;

  const mine = offers.filter((offer) => offer.user_id === userId);
  const cards = new Map<string, TradeCard>();
  for (const { artist, cards: group } of collection) {
    for (const { id, title, rarity, special, serials } of group) {
      if (special) continue; // never traded, as in create_trade in schema.sql
      const promised = mine.filter((offer) => offer.card_id === id).length;
      cards.set(id, {
        id,
        title,
        rarity,
        artistName: artist.name,
        color: artist.color,
        owned: serials.length,
        // As in spare_copies in schema.sql: one copy always stays.
        spare: Math.max(0, serials.length - 1 - promised),
      });
    }
  }

  const others = offers
    .filter((offer) => offer.user_id !== userId)
    .slice(0, OFFERS_SHOWN);
  const names = new Map(
    others.length === 0
      ? []
      : unwrap(
          await supabase
            .from("profiles")
            .select("id, username")
            .in("id", [...new Set(others.map((offer) => offer.user_id))])
            .overrideTypes<
              { id: string; username: string }[],
              { merge: false }
            >(),
        ).map(({ id, username }) => [id, username]),
  );
  const toOffer = (offer: (typeof offers)[number]): TradeOffer => ({
    id: offer.id,
    username: names.get(offer.user_id) ?? "un fan",
    given: cards.get(offer.card_id)!,
    wanted: cards.get(offer.wanted_card_id)!,
  });

  // First what the fan can accept now, and among those the cards they miss.
  const score = ({ given, wanted }: TradeOffer) =>
    (wanted.spare > 0 ? 2 : 0) + (given.owned === 0 ? 1 : 0);
  return {
    mine: mine.map(toOffer),
    others: others.map(toOffer).sort((a, b) => score(b) - score(a)),
    cards: [...cards.values()],
  };
}

export type RankedFan = {
  place: number;
  username: string;
  points: number;
  is_me: boolean;
};

/** The artist's top 10 and the fan's own place, or null before supabase/upgrade.sql. */
export async function getRanking(artistId: string) {
  const { data, error } = await createAdminClient().rpc("artist_ranking", {
    p_artist_id: artistId,
    p_user_id: await getUserId(),
  });
  return error ? null : (data as RankedFan[]);
}
