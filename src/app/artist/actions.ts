"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/(app)/actions";
import { getArtists } from "@/lib/data";
import { parseRomanianTime } from "@/lib/day";
import {
  isPosition,
  type Position,
  VENUE_ACCURACY_METERS,
} from "@/lib/location";
import { DROP } from "@/lib/drops";
import { NEWS_KINDS, NEWS_TITLE_LENGTH } from "@/lib/news";
import { canViewDashboards } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

/** Puts a pack on sale for a few minutes. Only for accounts with dashboard access. */
export async function startDrop(artistId: string): Promise<ActionResult<null>> {
  if (!(await canViewDashboards())) {
    return { ok: false, error: "Contul tău nu poate porni un drop." };
  }
  const artist = (await getArtists()).find(({ id }) => id === artistId);
  if (!artist) return { ok: false, error: "Artistul nu există." };

  const supabase = createAdminClient();
  const running = await supabase
    .from("packs")
    .select("id")
    .eq("artist_id", artist.id)
    .gt("ends_at", new Date().toISOString());
  if (running.error) {
    console.error("Reading drops failed:", running.error.message);
    return { ok: false, error: "Ceva nu a mers. Încearcă din nou." };
  }
  if (running.data.length > 0) {
    return { ok: false, error: "Un drop este deja pornit." };
  }

  const { error } = await supabase.from("packs").insert({
    name: `Drop live ${artist.name}`,
    artist_id: artist.id,
    cost_points: DROP.cost,
    total_supply: DROP.packs,
    remaining: DROP.packs,
    ends_at: new Date(Date.now() + DROP.minutes * 60 * 1000).toISOString(),
  });
  if (error) {
    console.error("Starting a drop failed:", error.message);
    return { ok: false, error: "Ceva nu a mers. Încearcă din nou." };
  }

  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

const FAILED = "Ceva nu a mers. Încearcă din nou.";
const NO_PERMISSION = "Contul tău nu are acces aici.";

/** Shows a piece of news on Home to everyone who follows the artist. */
export async function publishNews(
  artistId: string,
  news: { kind: string; title: string; url: string },
): Promise<ActionResult<null>> {
  if (!(await canViewDashboards())) return { ok: false, error: NO_PERMISSION };

  const title = news.title.trim();
  const url = news.url.trim();
  if (!Object.hasOwn(NEWS_KINDS, news.kind))
    return { ok: false, error: FAILED };
  if (title.length === 0 || title.length > NEWS_TITLE_LENGTH) {
    return {
      ok: false,
      error: `Scrie un titlu de cel mult ${NEWS_TITLE_LENGTH} de caractere.`,
    };
  }
  if (url && !(URL.canParse(url) && url.startsWith("https://"))) {
    return { ok: false, error: "Linkul trebuie să înceapă cu https://" };
  }

  const { error } = await createAdminClient()
    .from("artist_news")
    .insert({ artist_id: artistId, kind: news.kind, title, url: url || null });
  if (error) {
    console.error("Publishing news failed:", error.message);
    return { ok: false, error: FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

/** Adds a concert, where fans can check in on its day. */
export async function addConcert(
  artistId: string,
  concert: { city: string; venue: string; startsAt: string; ticketUrl: string },
): Promise<ActionResult<null>> {
  if (!(await canViewDashboards())) return { ok: false, error: NO_PERMISSION };

  const city = concert.city.trim();
  const venue = concert.venue.trim();
  const startsAt = parseRomanianTime(concert.startsAt);
  if (!city || city.length > 40 || !venue || venue.length > 60 || !startsAt) {
    return { ok: false, error: "Completează orașul, locul și data." };
  }
  if (startsAt.getTime() < Date.now() - 8 * 60 * 60 * 1000) {
    return { ok: false, error: "Data a trecut deja." };
  }
  const ticketUrl = concert.ticketUrl.trim();
  if (
    ticketUrl &&
    !(URL.canParse(ticketUrl) && ticketUrl.startsWith("https://"))
  ) {
    return {
      ok: false,
      error: "Linkul de bilete trebuie să înceapă cu https://",
    };
  }

  const { error } = await createAdminClient()
    .from("concerts")
    .insert({
      artist_id: artistId,
      city,
      venue,
      starts_at: startsAt.toISOString(),
      ticket_url: ticketUrl || null,
    });
  if (error?.code === "23505") {
    return { ok: false, error: "Artistul are deja un concert în ziua asta." };
  }
  if (error) {
    console.error("Adding a concert failed:", error.message);
    return { ok: false, error: FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

/** Saves where the concert is, or with null stops asking fans to be there. */
export async function setConcertLocation(
  concertId: string,
  position: Position | null,
): Promise<ActionResult<null>> {
  if (!(await canViewDashboards())) return { ok: false, error: NO_PERMISSION };
  if (position && !isPosition(position)) return { ok: false, error: FAILED };
  if (position && position.accuracy > VENUE_ACCURACY_METERS) {
    return {
      ok: false,
      error:
        "Locația nu e destul de precisă. Deschide dashboardul de pe telefon, la sală.",
    };
  }

  const locations = createAdminClient().from("concert_locations");
  const { error } = position
    ? await locations.upsert({
        concert_id: concertId,
        latitude: position.latitude,
        longitude: position.longitude,
      })
    : await locations.delete().eq("concert_id", concertId);
  if (error) {
    console.error("Saving a concert location failed:", error.message);
    return { ok: false, error: FAILED };
  }
  revalidatePath("/artist", "layout");
  return { ok: true, data: null };
}

/** Check-ins that were already made at the concert still count. */
export async function deleteConcert(
  concertId: string,
): Promise<ActionResult<null>> {
  if (!(await canViewDashboards())) return { ok: false, error: NO_PERMISSION };
  const { error } = await createAdminClient()
    .from("concerts")
    .delete()
    .eq("id", concertId);
  if (error) {
    console.error("Deleting a concert failed:", error.message);
    return { ok: false, error: FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

export async function deleteNews(newsId: string): Promise<ActionResult<null>> {
  if (!(await canViewDashboards())) return { ok: false, error: NO_PERMISSION };
  const { error } = await createAdminClient()
    .from("artist_news")
    .delete()
    .eq("id", newsId);
  if (error) {
    console.error("Deleting news failed:", error.message);
    return { ok: false, error: FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

export type RewardCheck = {
  code: string;
  reward: string;
  username: string;
  usedAt: string | null;
};

const usedAtFormat = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Bucharest",
});

async function findRewardCode(
  input: string,
): Promise<ActionResult<RewardCheck>> {
  const code = input.trim().toUpperCase();
  const supabase = createAdminClient();
  const redemption = await supabase
    .from("reward_redemptions")
    .select("user_id, reward_id, used_at")
    .eq("code", code)
    .maybeSingle<{
      user_id: string;
      reward_id: string;
      used_at: string | null;
    }>();
  if (redemption.error) {
    console.error("Reading a reward code failed:", redemption.error.message);
    return { ok: false, error: FAILED };
  }
  if (!redemption.data) return { ok: false, error: "Codul nu există." };

  const { user_id, reward_id, used_at } = redemption.data;
  const [reward, profile] = await Promise.all([
    supabase
      .from("rewards")
      .select("title")
      .eq("id", reward_id)
      .single<{ title: string }>(),
    supabase
      .from("profiles")
      .select("username")
      .eq("id", user_id)
      .single<{ username: string }>(),
  ]);
  if (reward.error || profile.error) return { ok: false, error: FAILED };
  return {
    ok: true,
    data: {
      code,
      reward: reward.data.title,
      username: profile.data.username,
      usedAt: used_at && usedAtFormat.format(new Date(used_at)),
    },
  };
}

export async function checkRewardCode(code: string) {
  if (!(await canViewDashboards())) {
    return { ok: false as const, error: NO_PERMISSION };
  }
  return findRewardCode(code);
}

/** Marks a code as used. Only the first of two simultaneous attempts succeeds. */
export async function markRewardUsed(
  input: string,
): Promise<ActionResult<RewardCheck>> {
  if (!(await canViewDashboards())) return { ok: false, error: NO_PERMISSION };

  const code = input.trim().toUpperCase();
  const { data, error } = await createAdminClient()
    .from("reward_redemptions")
    .update({ used_at: new Date().toISOString() })
    .eq("code", code)
    .is("used_at", null)
    .select("id");
  if (error) {
    console.error("Using a reward code failed:", error.message);
    return { ok: false, error: FAILED };
  }
  if (data.length === 0) {
    return {
      ok: false,
      error: "Codul a fost folosit între timp sau nu există.",
    };
  }
  revalidatePath("/", "layout");
  return findRewardCode(code);
}
