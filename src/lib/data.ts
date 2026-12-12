import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { cache } from "react";
import { getUserId } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { RARITY_STYLE } from "@/components/game-card";
import { getConcerts } from "@/lib/concerts";
import { dayInRomania } from "@/lib/day";
import { count } from "@/lib/format";
import {
  getLook,
  RARITIES,
  type Artist,
  type Card,
  type Pack,
  type Quest,
  type Reward,
  type VoteCard,
} from "@/lib/types";

export function unwrap<T>(result: { data: T | null; error: PostgrestError | null }) {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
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

  // The daily login alone does not count; see complete_quest.
  const isActiveToday = profile.last_active_date === dayInRomania();
  const isStreakAlive =
    isActiveToday || profile.last_active_date === dayInRomania(1);
  return {
    username: profile.username,
    points: profile.points,
    // The stored streak is only reset by the next quest that counts, so hide a broken one.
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

/**
 * Packs as open_pack will treat them: the daily one refilled on a new day, and free for
 * a fan who has never opened a pack.
 */
export async function getPacks() {
  const supabase = await createClient();
  const [packs, freePack] = await Promise.all([
    supabase
      .from("packs")
      .select("*") // restocked_on is missing until supabase/upgrade.sql has run
      .order("cost_points")
      .overrideTypes<Pack[], { merge: false }>(),
    createAdminClient().rpc("has_free_pack", { p_user_id: await getUserId() }),
  ]);
  const today = dayInRomania();
  return unwrap(packs).map((pack) => ({
    ...pack,
    remaining:
      pack.restocked_on && pack.restocked_on < today
        ? pack.total_supply
        : pack.remaining,
    cost_points:
      freePack.data === true && pack.artist_id === null ? 0 : pack.cost_points,
  }));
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

// Everyday quests first. The video quests of older databases are not listed, so they
// are left out.
const QUEST_ORDER: Record<Quest["type"], number> = {
  daily_login: 0,
  card_vote: 1,
  share: 2,
  concert_checkin: 3,
};

/** Today's quests. The concert ones are only there on the day of a concert. */
export async function getQuests() {
  const userId = await getUserId();
  const supabase = await createClient();
  const [quests, completions, artists, concerts] = await Promise.all([
    supabase
      .from("quests")
      .select("id, artist_id, type, title, points")
      .eq("active", true)
      .order("title")
      .overrideTypes<Quest[], { merge: false }>(),
    supabase
      .from("quest_completions")
      .select("quest_id, day")
      .eq("user_id", userId)
      .in("day", [dayInRomania(), dayInRomania(1)])
      .overrideTypes<{ quest_id: string; day: string }[], { merge: false }>(),
    getArtists(),
    getConcerts(),
  ]);

  const done = unwrap(completions);
  return unwrap(quests)
    .filter(({ type }) => type in QUEST_ORDER)
    .map((quest) => {
      const concert = concerts?.find(
        ({ artist_id, isOpen }) => isOpen && artist_id === quest.artist_id,
      );
      // A concert that goes on after midnight still belongs to the day before.
      const day = concert?.day ?? dayInRomania();
      return {
        quest,
        artist: artists.find((a) => a.id === quest.artist_id) ?? null,
        concert,
        isDone: done.some((c) => c.quest_id === quest.id && c.day === day),
      };
    })
    .filter(
      ({ quest, concert }) =>
        quest.type !== "concert_checkin" || concerts === null || concert,
    )
    .sort((a, b) => QUEST_ORDER[a.quest.type] - QUEST_ORDER[b.quest.type]);
}

/** The two cards of today's vote; none until supabase/upgrade.sql has run. */
export async function getVoteCards(): Promise<VoteCard[]> {
  const [{ data }, collection] = await Promise.all([
    createAdminClient().rpc("daily_vote_cards"),
    getCollection(),
  ]);
  const ids = (data ?? []) as string[];
  return ids.flatMap((id) =>
    collection.flatMap(({ artist, cards }) =>
      cards
        .filter((card) => card.id === id)
        .map(({ title, rarity }) => ({
          id,
          title,
          rarity,
          artistName: artist.name,
          color: artist.color,
        })),
    ),
  );
}

/** What the quests completed today are worth, even if the limit cut some of it. */
export async function getPointsToday() {
  const userId = await getUserId();
  const supabase = await createClient();
  const [quests, completions] = await Promise.all([
    supabase
      .from("quests")
      .select("id, points")
      .overrideTypes<{ id: string; points: number }[], { merge: false }>(),
    supabase
      .from("quest_completions")
      .select("quest_id")
      .eq("user_id", userId)
      .eq("day", dayInRomania())
      .overrideTypes<{ quest_id: string }[], { merge: false }>(),
  ]);
  const done = new Set(unwrap(completions).map(({ quest_id }) => quest_id));
  return unwrap(quests)
    .filter(({ id }) => done.has(id))
    .reduce((sum, quest) => sum + quest.points, 0);
}

/** Every card, grouped by artist, with the copies the fan owns. */
export const getCollection = cache(async () => {
  const userId = await getUserId();
  const supabase = await createClient();
  const [cards, owned, artists] = await Promise.all([
    supabase
      .from("cards")
      .select("*") // special is missing until supabase/upgrade.sql has run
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
      .map((card) => ({ ...card, serials: serials.get(card.id) ?? [] }))
      // The special cards at the end, each group still by rarity
      .sort((a, b) => Number(!!a.special) - Number(!!b.special)),
  }));
});

/** How many concerts of each artist the fan has checked in at. */
export async function getConcertCounts() {
  const userId = await getUserId();
  const supabase = await createClient();
  const quests = unwrap(
    await supabase
      .from("quests")
      .select("id, artist_id")
      .eq("type", "concert_checkin")
      .overrideTypes<{ id: string; artist_id: string }[], { merge: false }>(),
  );
  const checkins = unwrap(
    await supabase
      .from("quest_completions")
      .select("quest_id")
      .eq("user_id", userId)
      .in(
        "quest_id",
        quests.map(({ id }) => id),
      )
      .overrideTypes<{ quest_id: string }[], { merge: false }>(),
  );
  const counts = new Map<string, number>();
  for (const { quest_id } of checkins) {
    const artistId = quests.find(({ id }) => id === quest_id)!.artist_id;
    counts.set(artistId, (counts.get(artistId) ?? 0) + 1);
  }
  return counts;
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
        .map((card) => ({
          title: card.title,
          rarity: getLook(card),
          serial,
          maxSupply: card.max_supply,
          artistName: artist.name,
          color: artist.color,
        })),
    ),
  );
}

/** Every reward with its conditions, the fewest concerts first, checked by the same rules as redeem_reward. */
export async function getRewards() {
  const userId = await getUserId();
  const supabase = await createClient();
  const [rewards, redemptions, collection, concerts] = await Promise.all([
    supabase
      .from("rewards")
      .select("*") // requires_concerts is missing until supabase/upgrade.sql has run
      .order("title")
      .overrideTypes<Reward[], { merge: false }>(),
    supabase
      .from("reward_redemptions")
      .select("*") // used_at is missing until supabase/upgrade.sql has run
      .eq("user_id", userId)
      .overrideTypes<
        { reward_id: string; code: string; used_at?: string | null }[],
        { merge: false }
      >(),
    getCollection(),
    getConcertCounts(),
  ]);

  const redeemed = new Map(
    unwrap(redemptions).map((redemption) => [redemption.reward_id, redemption]),
  );

  return unwrap(rewards)
    .map((reward) => {
      const group = collection.find(
        ({ artist }) => artist.id === reward.artist_id,
      );
      const rarity = reward.requires_rarity;
      const concertsNeeded = reward.requires_concerts ?? 0;
      const concertsAttended = concerts.get(reward.artist_id) ?? 0;
      const conditions: { text: string; isMet: boolean }[] = [];

      if (concertsNeeded > 0) {
        conditions.push({
          text: `Vii la ${count(concertsNeeded, "concert", "concerte")} (ai fost la ${concertsAttended})`,
          isMet: concertsAttended >= concertsNeeded,
        });
      }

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
              !card.special &&
              RARITIES.indexOf(card.rarity) >= minimum,
          ),
        });
      }
      if (reward.requires_all_cards) {
        const needed = group?.cards.filter((card) => !card.special) ?? [];
        const owned = needed.filter((card) => card.serials.length > 0);
        conditions.push({
          text: `Ai toate cele ${count(needed.length, "card", "carduri")} ${group?.artist.name}, fără cele speciale (ai ${owned.length})`,
          isMet: needed.length > 0 && owned.length === needed.length,
        });
      }

      const { code, used_at } = redeemed.get(reward.id) ?? {};
      return {
        ...reward,
        artist: group?.artist,
        concertsNeeded,
        conditions,
        code,
        isUsed: !!used_at,
        isUnlocked: code !== undefined || conditions.every((c) => c.isMet),
      };
    })
    .sort((a, b) => a.concertsNeeded - b.concertsNeeded);
}
