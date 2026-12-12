import "server-only";
import { unwrap } from "@/lib/data";
import { dayInRomania } from "@/lib/day";
import type { NewsKind } from "@/lib/news";
import { getUserId } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

const NEWS_SHOWN = 3;
const NEWS_DAYS = 14;

export type ArtistNews = {
  id: string;
  artist_id: string;
  kind: NewsKind;
  title: string;
  url: string | null;
  published_at: string;
};

/** "azi", "ieri" or "acum 3 zile". */
function formatAge(publishedAt: string) {
  const day = dayInRomania(0, Date.parse(publishedAt));
  for (let age = 0; age <= NEWS_DAYS; age++) {
    if (dayInRomania(age) === day) {
      return age === 0 ? "azi" : age === 1 ? "ieri" : `acum ${age} zile`;
    }
  }
  return "";
}

/**
 * The fan's favourite artists and their latest news that the fan has not dismissed yet.
 * Null while the database does not have supabase/upgrade.sql.
 */
export async function getFavorites() {
  const userId = await getUserId();
  const supabase = await createClient();
  const [favorites, profile] = await Promise.all([
    supabase
      .from("favorite_artists")
      .select("artist_id")
      .eq("user_id", userId)
      .overrideTypes<{ artist_id: string }[], { merge: false }>(),
    supabase
      .from("profiles")
      .select("news_seen_at")
      .eq("id", userId)
      .single<{ news_seen_at: string | null }>(),
  ]);
  if (favorites.error || profile.error) return null;

  const artistIds = favorites.data.map(({ artist_id }) => artist_id);
  if (artistIds.length === 0) return { artistIds, news: [] };

  const oldest = Date.now() - NEWS_DAYS * 24 * 60 * 60 * 1000;
  const seen = Date.parse(profile.data.news_seen_at ?? "") || 0;
  const news = unwrap(
    await supabase
      .from("artist_news")
      .select("id, artist_id, kind, title, url, published_at")
      .in("artist_id", artistIds)
      .gt("published_at", new Date(Math.max(oldest, seen)).toISOString())
      .order("published_at", { ascending: false })
      .limit(NEWS_SHOWN)
      .overrideTypes<ArtistNews[], { merge: false }>(),
  );
  return {
    artistIds,
    news: news.map((item) => ({ ...item, age: formatAge(item.published_at) })),
  };
}
