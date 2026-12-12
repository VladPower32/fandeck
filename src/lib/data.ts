import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { cache } from "react";
import { getUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Artist, Card, Pack, Quest } from "@/lib/types";

function unwrap<T>(result: { data: T | null; error: PostgrestError | null }) {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

/** Calendar day in Romania, matching the day used by complete_quest. */
function dayInRomania(daysAgo = 0) {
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
