import "server-only";
import { dayInRomania, getArtists, unwrap } from "@/lib/data";
import { canViewDashboards } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Quest } from "@/lib/types";

const PAGE_SIZE = 1000; // the most rows Supabase returns per request
const CHART_DAYS = 30;
const TOP_FANS = 10;

type Completion = { user_id: string; quest_id: string; day: string };

export type DayActivity = { day: string; videos: number; checkins: number };

async function getCompletions(questIds: string[]) {
  const supabase = createAdminClient();
  const all: Completion[] = [];
  while (true) {
    const page = unwrap(
      await supabase
        .from("quest_completions")
        .select("user_id, quest_id, day")
        .in("quest_id", questIds)
        .order("id")
        .range(all.length, all.length + PAGE_SIZE - 1)
        .overrideTypes<Completion[], { merge: false }>(),
    );
    all.push(...page);
    if (page.length < PAGE_SIZE) return all;
  }
}

/** The last days as YYYY-MM-DD, oldest first, ending today. */
function lastDays(n: number) {
  const today = Date.parse(dayInRomania());
  return Array.from({ length: n }, (_, i) =>
    new Date(today - (n - 1 - i) * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10),
  );
}

/**
 * Figures over all fans of one artist, or null if there is no such artist.
 * Throws without permission, because the admin client skips RLS.
 */
export async function getArtistDashboard(artistId: string) {
  if (!(await canViewDashboards())) throw new Error("No dashboard permission");

  const artist = (await getArtists()).find(({ id }) => id === artistId);
  if (!artist) return null;

  const supabase = createAdminClient();
  const [statsResult, questsResult, dropResult] = await Promise.all([
    supabase
      .from("artist_stats")
      .select("unique_fans, minutes_watched, concert_checkins")
      .eq("artist_id", artistId)
      .single<{
        unique_fans: number;
        minutes_watched: number;
        concert_checkins: number;
      }>(),
    supabase
      .from("quests")
      .select("id, type, points, checkin_code")
      .eq("artist_id", artistId)
      .overrideTypes<
        (Pick<Quest, "id" | "type" | "points"> & {
          checkin_code: string | null;
        })[],
        { merge: false }
      >(),
    supabase
      .from("packs")
      .select("remaining, total_supply, ends_at")
      .eq("artist_id", artistId)
      .gt("ends_at", new Date().toISOString())
      .limit(1)
      .overrideTypes<
        { remaining: number; total_supply: number; ends_at: string }[],
        { merge: false }
      >(),
  ]);
  const stats = unwrap(statsResult);
  const quests = new Map(unwrap(questsResult).map((q) => [q.id, q]));
  const completions = await getCompletions([...quests.keys()]);

  const activity = new Map<string, DayActivity>(
    lastDays(CHART_DAYS).map((day) => [day, { day, videos: 0, checkins: 0 }]),
  );
  const fans = new Map<string, { points: number; quests: number }>();
  for (const { user_id, quest_id, day } of completions) {
    const quest = quests.get(quest_id)!;
    const entry = activity.get(day);
    if (entry && quest.type === "youtube_watch") entry.videos += 1;
    if (entry && quest.type === "concert_checkin") entry.checkins += 1;

    const fan = fans.get(user_id) ?? { points: 0, quests: 0 };
    fan.points += quest.points;
    fan.quests += 1;
    fans.set(user_id, fan);
  }

  const top = [...fans]
    .map(([id, fan]) => ({ id, ...fan }))
    .sort((a, b) => b.points - a.points || a.id.localeCompare(b.id))
    .slice(0, TOP_FANS);
  const names = new Map(
    unwrap(
      await supabase
        .from("profiles")
        .select("id, username")
        .in(
          "id",
          top.map(({ id }) => id),
        )
        .overrideTypes<{ id: string; username: string }[], { merge: false }>(),
    ).map(({ id, username }) => [id, username]),
  );

  return {
    artist,
    drop: unwrap(dropResult).at(0),
    checkinCode: [...quests.values()].find((q) => q.checkin_code)?.checkin_code,
    uniqueFans: stats.unique_fans,
    minutesWatched: stats.minutes_watched,
    concertCheckins: stats.concert_checkins,
    topFans: top.map((fan) => ({ ...fan, username: names.get(fan.id) ?? "—" })),
    activity: [...activity.values()],
  };
}
