export const RARITIES = ["common", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

export type Artist = { id: string; name: string; color: string };

export type Card = {
  id: string;
  artist_id: string;
  title: string;
  rarity: Rarity;
  max_supply: number | null;
};

export type Pack = {
  id: string;
  artist_id: string | null;
  name: string;
  cost_points: number;
  cards_per_pack: number;
  total_supply: number;
  remaining: number;
  ends_at: string | null;
};

export type Quest = {
  id: string;
  artist_id: string | null;
  type: "youtube_watch" | "concert_checkin" | "daily_login" | "share";
  title: string;
  points: number;
  youtube_video_id: string | null;
  min_seconds: number | null;
};

export type RewardKind = "merch" | "ticket" | "meet_greet";

export type Reward = {
  id: string;
  artist_id: string;
  title: string;
  kind: RewardKind;
  requires_card_id: string | null;
  requires_rarity: Rarity | null;
  cost_points: number | null;
  stock: number;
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
  /** Points given back because the fan already had this card; 0 for a new one. */
  refund: number;
};
