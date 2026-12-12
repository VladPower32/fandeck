"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isCheckinCodeValid } from "@/lib/checkin-code";
import { getConcerts } from "@/lib/concerts";
import { toSource } from "@/lib/invites";
import { isAtVenue, isPosition, type Position } from "@/lib/location";
import { MAX_POINTS } from "@/lib/points";
import { getUserId, isDemoAccount } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseUsername, USERNAME_HINT } from "@/lib/username";
import type { Artist, OpenedCard, Rarity } from "@/lib/types";

export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; error: string };

/** needsLocation: the code is right, but send the fan's position too. */
export type CheckinResult =
  ActionResult<QuestReward> | { ok: false; error: string; needsLocation: true };

export type SpecialCard = { title: string; serial: number };

export type QuestReward = {
  points_earned: number;
  points: number;
  streak_days: number;
  /** The limit cut the points. Missing until supabase/upgrade.sql has run. */
  is_capped?: boolean;
  /** After a vote: how many percent chose the same card, or null for the first vote. */
  vote_share?: number | null;
  /** The artist's card, at the first concert. Missing until supabase/upgrade.sql has run. */
  special_card?: SpecialCard | null;
};

// Codes raised by the functions in supabase/schema.sql.
const ERROR_MESSAGES: Record<string, string> = {
  pack_expired: "Pachetul nu mai este disponibil.",
  pack_sold_out: "Pachetul s-a epuizat.",
  not_enough_points: "Nu ai destui FanPoints.",
  no_cards_available: "Nu mai sunt carduri în acest pachet.",
  no_concert_now: "Azi nu e niciun concert al acestui artist.",
  quest_inactive: "Quest-ul nu mai este activ.",
  invalid_checkin_code: "Codul nu este corect.",
  already_redeemed:
    "Ai revendicat deja recompensa. Reîncarcă pagina ca să vezi codul.",
  out_of_stock: "Recompensa s-a epuizat.",
  not_enough_concerts: "Mai ai de mers la concerte pentru recompensa asta.",
  card_is_special: "Cardurile speciale nu se pot crea sau schimba.",
  missing_required_card: "Îți lipsește cardul cerut.",
  missing_required_cards: "Îți mai lipsesc carduri de la acest artist.",
  missing_required_rarity: "Îți lipsește un card cu raritatea cerută.",
  already_completed: "Ai făcut deja acest quest azi.",
  no_spare_copy: "Nu mai ai un duplicat liber din acest card.",
  different_rarity: "Poți schimba doar carduri de aceeași raritate.",
  too_many_offers: "Poți avea cel mult 5 oferte deschise.",
  already_owned: "Ai deja acest card.",
  card_sold_out: "Toate exemplarele acestui card au fost date.",
  not_enough_sparks: "Nu ai destule Scântei.",
  vote_closed: "Votul de azi s-a schimbat. Reîncarcă pagina.",
  trade_unavailable: "Oferta nu mai este disponibilă.",
};

function fail(code: string): { ok: false; error: string } {
  const error = ERROR_MESSAGES[code];
  if (!error) console.error("Game action failed:", code);
  return { ok: false, error: error ?? "Ceva nu a mers. Încearcă din nou." };
}

export async function openPack(
  packId: string,
): Promise<ActionResult<OpenedCard[]>> {
  const userId = await getUserId();
  const supabase = createAdminClient();

  // Loaded first, so that nothing can fail after the points are spent.
  const artists = await supabase
    .from("artists")
    .select("id, name, color")
    .overrideTypes<Artist[], { merge: false }>();
  if (artists.error) return fail(artists.error.message);

  const { data, error } = await supabase.rpc("open_pack", {
    p_user_id: userId,
    p_pack_id: packId,
  });
  if (error) return fail(error.message);

  revalidatePath("/", "layout");

  const opened = data as {
    cards: {
      user_card_id: string;
      artist_id: string;
      title: string;
      rarity: Rarity;
      serial: number;
      max_supply: number | null;
      sparks?: number; // missing until supabase/upgrade.sql has run
    }[];
  };
  return {
    ok: true,
    data: opened.cards.map((card) => {
      const artist = artists.data.find((a) => a.id === card.artist_id);
      return {
        userCardId: card.user_card_id,
        title: card.title,
        rarity: card.rarity,
        serial: card.serial,
        maxSupply: card.max_supply,
        artistName: artist?.name ?? "",
        color: artist?.color ?? "#6d70c9",
        sparks: card.sparks ?? 0,
      };
    }),
  };
}

/** Fills the demo account up to the limit between rehearsals. Refused for everyone else. */
export async function addDemoPoints(): Promise<ActionResult<null>> {
  if (!(await isDemoAccount())) {
    return { ok: false, error: "Doar contul demo poate face asta." };
  }

  const userId = await getUserId();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("profiles")
    .update({ points: MAX_POINTS })
    .eq("id", userId);
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

/** The code is not returned: the refreshed rewards page shows it. */
export async function redeemReward(
  rewardId: string,
): Promise<ActionResult<null>> {
  const { error } = await createAdminClient().rpc("redeem_reward", {
    p_user_id: await getUserId(),
    p_reward_id: rewardId,
  });
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

/** Makes a missing card from Scântei and returns its serial number. */
export async function craftCard(cardId: string): Promise<ActionResult<number>> {
  const { data, error } = await createAdminClient().rpc("craft_card", {
    p_user_id: await getUserId(),
    p_card_id: cardId,
  });
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: data as number };
}

/** Runs one of the trade functions, which check the cards of both fans. */
async function runTrade(
  name: "create_trade" | "accept_trade" | "cancel_trade",
  args: Record<string, string>,
): Promise<ActionResult<null>> {
  const { error } = await createAdminClient().rpc(name, {
    p_user_id: await getUserId(),
    ...args,
  });
  // Also after an error: the page was showing something that is no longer true.
  revalidatePath("/", "layout");
  return error ? fail(error.message) : { ok: true, data: null };
}

export async function createTrade(cardId: string, wantedCardId: string) {
  return runTrade("create_trade", {
    p_card_id: cardId,
    p_wanted_card_id: wantedCardId,
  });
}

export async function acceptTrade(tradeId: string) {
  return runTrade("accept_trade", { p_trade_id: tradeId });
}

export async function cancelTrade(tradeId: string) {
  return runTrade("cancel_trade", { p_trade_id: tradeId });
}

async function runCompleteQuest(
  questId: string,
  checkinCode?: string,
): Promise<ActionResult<QuestReward>> {
  const { data, error } = await createAdminClient().rpc("complete_quest", {
    p_user_id: await getUserId(),
    p_quest_id: questId,
    p_checkin_code: checkinCode,
  });
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: data as QuestReward };
}

/** Votes for one of today's two cards, which completes the daily vote quest. */
export async function voteCard(
  cardId: string,
): Promise<ActionResult<QuestReward>> {
  const { data, error } = await createAdminClient().rpc("vote_card", {
    p_user_id: await getUserId(),
    p_card_id: cardId,
  });
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: data as QuestReward };
}

/**
 * Refuses a check-in from elsewhere, at concerts whose location is saved. The fan's
 * position is only compared here and never stored.
 */
async function checkLocation(artistId: string, position: unknown) {
  const concert = (await getConcerts())?.find(
    ({ artist_id, isOpen }) => isOpen && artist_id === artistId,
  );
  if (!concert) return null; // complete_quest says that there is no concert
  const venue = await createAdminClient()
    .from("concert_locations")
    .select("latitude, longitude")
    .eq("concert_id", concert.id)
    .maybeSingle<{ latitude: number; longitude: number }>();
  // PGRST205: the table is missing until supabase/upgrade.sql has run.
  if (venue.error?.code === "PGRST205") return null;
  if (venue.error) return fail(venue.error.message);
  if (!venue.data) return null;

  if (!isPosition(position)) {
    return {
      ok: false as const,
      error: "Avem nevoie de locație ca să vedem că ești la concert.",
      needsLocation: true as const,
    };
  }
  if (isAtVenue(position, venue.data)) return null;
  return {
    ok: false as const,
    error: `Nu pari să fii la ${concert.venue}. Dacă ești acolo, mergi mai aproape de intrare și încearcă din nou.`,
  };
}

export async function completeQuest(
  questId: string,
  checkinCode?: string,
  position?: Position,
): Promise<CheckinResult> {
  if (checkinCode === undefined) return runCompleteQuest(questId);

  // Fans send the code that is on the venue's screen right now. Only then does the
  // server pass on the concert's permanent code, which never reaches a browser.
  if (!isCheckinCodeValid(questId, checkinCode)) {
    return {
      ok: false,
      error: "Codul nu este corect sau a expirat. Scanează codul de pe ecran.",
    };
  }
  const quest = await createAdminClient()
    .from("quests")
    .select("checkin_code, artist_id")
    .eq("id", questId)
    .single<{ checkin_code: string | null; artist_id: string }>();
  if (quest.error) return fail(quest.error.message);

  const refusal = await checkLocation(quest.data.artist_id, position);
  if (refusal) return refusal;
  return runCompleteQuest(questId, quest.data.checkin_code ?? undefined);
}

/** The name that other fans see in rankings, trades and shared collections. */
export async function setUsername(name: string): Promise<ActionResult<null>> {
  const username = parseUsername(name);
  if (!username) return { ok: false, error: `Alege ${USERNAME_HINT}.` };
  const { error } = await createAdminClient()
    .from("profiles")
    .update({ username })
    .eq("id", await getUserId());
  if (error?.code === "23505") {
    return { ok: false, error: "Numele e deja luat. Alege altul." };
  }
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

/** Follows or stops following an artist, whose news then appear on Home. */
export async function setFavorite(
  artistId: string,
  isFavorite: boolean,
): Promise<ActionResult<null>> {
  const row = { user_id: await getUserId(), artist_id: artistId };
  const favorites = createAdminClient().from("favorite_artists");
  const { error } = isFavorite
    ? await favorites.upsert(row, { ignoreDuplicates: true })
    : await favorites.delete().match(row);
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

/** Gives the special card to a fan who came through an artist's link. */
export async function claimArtistCard(
  slug: string,
  source: string,
): Promise<ActionResult<null>> {
  const { error } = await createAdminClient().rpc("claim_artist_link", {
    p_user_id: await getUserId(),
    p_slug: slug,
    p_source: toSource(source),
  });
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: null };
}

/** Hides the news shown on Home until the next ones. */
export async function markNewsSeen() {
  const { error } = await createAdminClient()
    .from("profiles")
    .update({ news_seen_at: new Date().toISOString() })
    .eq("id", await getUserId());
  if (error) console.error("Marking news as seen failed:", error.message);
  revalidatePath("/", "layout");
}

/** The path of the fan's public collection page, which exists from the first share on. */
export async function createShareLink() {
  const userId = await getUserId();
  const supabase = createAdminClient();
  // Keeps an earlier code, so that links already sent go on working.
  await supabase
    .from("profiles")
    .update({ share_code: randomBytes(6).toString("hex") })
    .eq("id", userId)
    .is("share_code", null);
  const { data } = await supabase
    .from("profiles")
    .select("share_code")
    .eq("id", userId)
    .single<{ share_code: string }>();
  return data ? `/f/${data.share_code}` : "/"; // before supabase/upgrade.sql
}
