import type { Rarity } from "@/lib/types";

/** Scântei needed to make a missing card; the same as in craft_card in schema.sql. */
export const CRAFT_COST: Record<Rarity, number> = {
  common: 20,
  rare: 60,
  epic: 200,
  legendary: 600,
};
