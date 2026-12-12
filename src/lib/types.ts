export const RARITIES = ["common", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

/** How a card looks: by rarity, or as one of the special cards that are never in packs. */
export type CardLook = Rarity | "special";

export type Artist = { id: string; name: string; color: string };

export type Card = {
  id: string;
  artist_id: string;
  title: string;
  rarity: Rarity;
  max_supply: number | null;
  /**
   * Set for the cards with the artist that are given for coming through the artist's link
   * or for a first concert. Missing until supabase/upgrade.sql has run.
   */
  special?: "link" | "concert" | null;
};

export const getLook = (card: Card): CardLook =>
  card.special ? "special" : card.rarity;

export type Pack = {
  id: string;
  artist_id: string | null;
  name: string;
  cost_points: number;
  cards_per_pack: number;
  total_supply: number;
  remaining: number;
  ends_at: string | null;
  /** The day the supply was last filled; null when it never is. */
  restocked_on?: string | null; // missing until supabase/upgrade.sql has run
};

export type Quest = {
  id: string;
  artist_id: string | null;
  type: "concert_checkin" | "daily_login" | "share" | "card_vote";
  title: string;
  points: number;
};

export type RewardKind = "merch" | "ticket" | "meet_greet";

export type Reward = {
  id: string;
  artist_id: string;
  title: string;
  kind: RewardKind;
  requires_card_id: string | null;
  requires_rarity: Rarity | null;
  /** All the artist's cards but the special ones; missing until supabase/upgrade.sql has run. */
  requires_all_cards?: boolean;
  /** Check-ins at the artist's concerts; missing until supabase/upgrade.sql has run. */
  requires_concerts?: number | null;
  stock: number;
};

/** One of the two cards in the daily vote. */
export type VoteCard = {
  id: string;
  title: string;
  artistName: string;
  color: string;
  rarity: Rarity;
};

/** A card that just came out of a pack. */
export type OpenedCard = {
  userCardId: string;
  title: string;
  rarity: Rarity;
  serial: number;
  maxSupply: number | null;
  artistName: string;
  color: string;
  /** Scântei received because the fan already had this card; 0 for a new one. */
  sparks: number;
};
