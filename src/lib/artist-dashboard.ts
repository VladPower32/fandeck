import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { getRanking } from "@/lib/community";
import { CHECKIN_HOURS, getConcerts } from "@/lib/concerts";
import { getArtists, unwrap } from "@/lib/data";
import { dayInRomania, formatDay } from "@/lib/day";
import { SOURCES, type Source } from "@/lib/invites";
import type { NewsKind } from "@/lib/news";
import { canViewDashboards } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

const PAGE_SIZE = 1000; // the most rows Supabase returns per request
const CHART_DAYS = 30;
const TOP_FANS = 10;
const NEWS_SHOWN = 3;

export type DayActivity = { day: string; cards: number; checkins: number };

export type SourceResult = {
  source: Source;
  fans: number;
  to_tickets: number;
  at_concert: number;
};
export type ConcertResult = {
  id: string;
  city: string;
  date: string;
  to_tickets: number;
  /** Null before the day of the concert. */
  checkins: number | null;
  /** Fans can no longer check in, so the invoice is final. */
  isOver: boolean;
};

/** Where the link's fans went next, or null until supabase/upgrade.sql has run. */
async function getTicketResults(artistId: string) {
  const supabase = createAdminClient();
  const args = { p_artist_id: artistId };
  const [sources, concerts] = await Promise.all([
    supabase.rpc("artist_link_results", args),
    supabase.rpc("artist_concert_results", args),
  ]);
  if (sources.error || concerts.error) return null;

  const today = dayInRomania();
  return {
    sources: sources.data as SourceResult[],
    concerts: (
      concerts.data as (Omit<ConcertResult, "date" | "isOver"> & {
        starts_at: string;
      })[]
    ).map(({ starts_at, checkins, ...concert }): ConcertResult => ({
      ...concert,
      date: formatDay(starts_at),
      isOver:
        Date.parse(starts_at) + CHECKIN_HOURS * 60 * 60 * 1000 < Date.now(),
      checkins:
        dayInRomania(0, Date.parse(starts_at)) <= today ? checkins : null,
    })),
  };
}

/** The concerts that have a location, or null until supabase/upgrade.sql has run. */
async function getLocatedConcerts(concertIds: string[]) {
  const { data, error } = await createAdminClient()
    .from("concert_locations")
    .select("concert_id")
    .in("concert_id", concertIds)
    .overrideTypes<{ concert_id: string }[], { merge: false }>();
  return error ? null : data.map(({ concert_id }) => concert_id);
}

/** All rows of a query, which Supabase only returns one page at a time. */
async function readAll<T>(
  readPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>,
) {
  const all: T[] = [];
  while (true) {
    const page = unwrap(await readPage(all.length, all.length + PAGE_SIZE - 1));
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
  const [stats, quests, drop, cards, followers, ranking, news, invite] =
    await Promise.all([
      supabase
        .from("artist_stats")
        .select("cards_distributed, concert_checkins")
        .eq("artist_id", artistId)
        .single<{ cards_distributed: number; concert_checkins: number }>(),
      supabase
        .from("quests")
        .select("id, checkin_code")
        .eq("artist_id", artistId)
        .eq("type", "concert_checkin")
        .overrideTypes<
          { id: string; checkin_code: string }[],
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
      supabase
        .from("cards")
        .select("id")
        .eq("artist_id", artistId)
        .overrideTypes<{ id: string }[], { merge: false }>(),
      // The rest is missing until supabase/upgrade.sql has run.
      supabase
        .from("favorite_artists")
        .select("user_id", { count: "exact", head: true })
        .eq("artist_id", artistId),
      getRanking(artistId),
      supabase
        .from("artist_news")
        .select("id, kind, title")
        .eq("artist_id", artistId)
        .order("published_at", { ascending: false })
        .limit(NEWS_SHOWN)
        .overrideTypes<
          { id: string; kind: NewsKind; title: string }[],
          { merge: false }
        >(),
      supabase
        .from("artists")
        .select("slug")
        .eq("id", artistId)
        .single<{ slug: string }>(),
    ]);

  // Fans who came through the artist's link, by where they found it.
  const invited = Object.fromEntries(
    Object.keys(SOURCES).map((source) => [source, 0]),
  ) as Record<Source, number>;
  if (!invite.error) {
    const referrals = await readAll<{ source: Source }>((from, to) =>
      supabase
        .from("artist_referrals")
        .select("source")
        .eq("artist_id", artistId)
        .order("user_id")
        .range(from, to),
    );
    for (const { source } of referrals) invited[source] += 1;
  }

  const cardIds = unwrap(cards).map(({ id }) => id);
  const questIds = unwrap(quests).map(({ id }) => id);
  const since = new Date(
    Date.now() - CHART_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();
  const [obtained, checkins] = await Promise.all([
    readAll<{ obtained_at: string }>((from, to) =>
      supabase
        .from("user_cards")
        .select("obtained_at")
        .in("card_id", cardIds)
        .gt("obtained_at", since)
        .order("id")
        .range(from, to),
    ),
    readAll<{ completed_at: string }>((from, to) =>
      supabase
        .from("quest_completions")
        .select("completed_at")
        .in("quest_id", questIds)
        .gt("completed_at", since)
        .order("id")
        .range(from, to),
    ),
  ]);

  const activity = new Map<string, DayActivity>(
    lastDays(CHART_DAYS).map((day) => [day, { day, cards: 0, checkins: 0 }]),
  );
  for (const { obtained_at } of obtained) {
    const entry = activity.get(dayInRomania(0, Date.parse(obtained_at)));
    if (entry) entry.cards += 1;
  }
  for (const { completed_at } of checkins) {
    const entry = activity.get(dayInRomania(0, Date.parse(completed_at)));
    if (entry) entry.checkins += 1;
  }

  const concerts =
    (await getConcerts())?.filter((c) => c.artist_id === artistId) ?? null;
  const totals = unwrap(stats);
  return {
    artist,
    drop: unwrap(drop).at(0),
    checkinCode: unwrap(quests).at(0)?.checkin_code,
    followers: followers.count,
    cardsCollected: totals.cards_distributed,
    concertCheckins: totals.concert_checkins,
    topFans: (ranking ?? []).filter(({ place }) => place <= TOP_FANS),
    news: news.error ? null : news.data,
    concerts,
    locatedIds: await getLocatedConcerts((concerts ?? []).map(({ id }) => id)),
    tickets: await getTicketResults(artistId),
    invite: invite.error ? null : { slug: invite.data.slug, fans: invited },
    activity: [...activity.values()],
  };
}
