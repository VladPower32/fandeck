import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { cache } from "react";
import { getUserId } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { RARITY_STYLE } from "@/components/game-card";
import { points as formatPoints } from "@/lib/format";
import {
  RARITIES,
  type Artist,
  type Card,
  type Pack,
  type Quest,
  type Reward,
} from "@/lib/types";

export function unwrap<T>(result: { data: T | null; error: PostgrestError | null }) {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

/** Calendar day in Romania, matching the day used by complete_quest. */
export function dayInRomania(daysAgo = 0) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Bucharest",
  }).format(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

export const getProfile = cache(async () => {
  const userId = await getUserId();
  const supabase = await createClient();
  const profile = unwrap(
    await supabase
      .from("profiles")
      .select("username, points, streak_days, last_active_date")
      .eq("id", userId)
      .single<{
        username: string;
        points: number;
        streak_days: number;
        last_active_date: string | null;
      }>(),
  );

  const isActiveToday = profile.last_active_date === dayInRomania();
  const isStreakAlive =
    isActiveToday || profile.last_active_date === dayInRomania(1);
  return {
    username: profile.username,
    points: profile.points,
    // The stored streak is only reset by the next quest, so hide a broken one.
    streakDays: isStreakAlive ? profile.streak_days : 0,
    isActiveToday,
  };
});

export const getArtists = cache(async () => {
  const supabase = await createClient();
  return unwrap(
    await supabase
      .from("artists")
      .select("id, name, color")
      .order("name")
      .overrideTypes<Artist[], { merge: false }>(),
  );
});

export async function getPacks() {
  const supabase = await createClient();
  return unwrap(
    await supabase
      .from("packs")
      .select(
        "id, artist_id, name, cost_points, cards_per_pack, total_supply, remaining, ends_at",
      )
      .order("cost_points")
      .overrideTypes<Pack[], { merge: false }>(),
  );
}

/**
 * Packs until a Legendary is certain, at most. Null while the database does not have
 * supabase/upgrade.sql, so that the app never promises what it cannot keep.
 */
export async function getPacksUntilLegendary() {
  const { data, error } = await createAdminClient().rpc("packs_until_legendary", {
    p_user_id: await getUserId(),
  });
  return error ? null : (data as number);
}

export async function getQuests() {
  const userId = await getUserId();
  const supabase = await createClient();
  const [quests, completions, artists] = await Promise.all([
    supabase
      .from("quests")
      .select(
        "id, artist_id, type, title, points, youtube_video_id, min_seconds",
      )
      .eq("active", true)
      .order("type")
      .order("title")
      .overrideTypes<Quest[], { merge: false }>(),
    supabase
      .from("quest_completions")
      .select("quest_id")
      .eq("user_id", userId)
      .eq("day", dayInRomania())
      .overrideTypes<{ quest_id: string }[], { merge: false }>(),
    getArtists(),
  ]);

  const doneToday = new Set(unwrap(completions).map((c) => c.quest_id));
  return unwrap(quests).map((quest) => ({
    quest,
    artist: artists.find((a) => a.id === quest.artist_id) ?? null,
    isDone: doneToday.has(quest.id),
  }));
}

/** Every card, grouped by artist, with the copies the fan owns. */
export async function getCollection() {
  const userId = await getUserId();
  const supabase = await createClient();
  const [cards, owned, artists] = await Promise.all([
    supabase
      .from("cards")
      .select("id, artist_id, title, rarity, max_supply")
      .order("rarity")
      .order("title")
      .overrideTypes<Card[], { merge: false }>(),
    supabase
      .from("user_cards")
      .select("card_id, serial")
      .eq("user_id", userId)
      .order("serial")
      .overrideTypes<{ card_id: string; serial: number }[], { merge: false }>(),
    getArtists(),
  ]);

  const serials = new Map<string, number[]>();
  for (const { card_id, serial } of unwrap(owned)) {
    serials.set(card_id, [...(serials.get(card_id) ?? []), serial]);
  }

  return artists.map((artist) => ({
    artist,
    cards: unwrap(cards)
      .filter((card) => card.artist_id === artist.id)
      .map((card) => ({ ...card, serials: serials.get(card.id) ?? [] })),
  }));
}

/** The fan's Scântei, or null while the database does not have supabase/upgrade.sql. */
export async function getSparks() {
  const userId = await getUserId();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("sparks")
    .eq("id", userId)
    .single<{ sparks: number }>();
  return error ? null : data.sparks;
}

/** The cards the fan got last, newest first, ready for GameCard. */
export async function getLatestCards(limit: number) {
  const userId = await getUserId();
  const supabase = await createClient();
  const [latest, collection] = await Promise.all([
    supabase
      .from("user_cards")
      .select("card_id, serial")
      .eq("user_id", userId)
      .order("obtained_at", { ascending: false })
      .order("id")
      .limit(limit)
      .overrideTypes<{ card_id: string; serial: number }[], { merge: false }>(),
    getCollection(),
  ]);

  return unwrap(latest).flatMap(({ card_id, serial }) =>
    collection.flatMap(({ artist, cards }) =>
      cards
        .filter(({ id }) => id === card_id)
        .map(({ title, rarity, max_supply }) => ({
          title,
          rarity,
          serial,
          maxSupply: max_supply,
          artistName: artist.name,
          color: artist.color,
        })),
    ),
  );
}

/** Every reward with its conditions, checked by the same rules as redeem_reward. */
export async function getRewards() {
  const userId = await getUserId();
  const supabase = await createClient();
  const [rewards, redemptions, collection, profile] = await Promise.all([
    supabase
      .from("rewards")
      .select(
        "id, artist_id, title, kind, requires_card_id, requires_rarity, cost_points, stock",
      )
      .order("title")
      .overrideTypes<Reward[], { merge: false }>(),
    supabase
      .from("reward_redemptions")
      .select("reward_id, code")
      .eq("user_id", userId)
      .overrideTypes<{ reward_id: string; code: string }[], { merge: false }>(),
    getCollection(),
    getProfile(),
  ]);

  const codes = new Map(
    unwrap(redemptions).map(({ reward_id, code }) => [reward_id, code]),
  );

  return unwrap(rewards)
    .map((reward) => {
      const group = collection.find(
        ({ artist }) => artist.id === reward.artist_id,
      );
      const { requires_rarity: rarity, cost_points: cost } = reward;
      const conditions: { text: string; isMet: boolean }[] = [];

      if (reward.requires_card_id) {
        const card = collection
          .flatMap(({ cards }) => cards)
          .find(({ id }) => id === reward.requires_card_id);
        conditions.push({
          text: card
            ? `Ai cardul ${card.title} (${RARITY_STYLE[card.rarity].label})`
            : "Ai cardul cerut",
          isMet: card !== undefined && card.serials.length > 0,
        });
      }
      if (rarity) {
        const minimum = RARITIES.indexOf(rarity);
        const isTop = minimum === RARITIES.length - 1;
        conditions.push({
          text: `Ai un card ${RARITY_STYLE[rarity].label}${isTop ? "" : " sau mai rar"} de la ${group?.artist.name}`,
          isMet: !!group?.cards.some(
            (card) =>
              card.serials.length > 0 &&
              RARITIES.indexOf(card.rarity) >= minimum,
          ),
        });
      }
      if (cost) {
        conditions.push({
          text: `Costă ${formatPoints(cost)} (ai ${profile.points.toLocaleString("ro-RO")})`,
          isMet: profile.points >= cost,
        });
      }

      const code = codes.get(reward.id);
      return {
        ...reward,
        artist: group?.artist,
        conditions,
        code,
        isUnlocked: code !== undefined || conditions.every((c) => c.isMet),
      };
    })
    .sort((a, b) => Number(b.isUnlocked) - Number(a.isUnlocked));
}
