"use server";

import { revalidatePath } from "next/cache";
import { DEMO_POINTS } from "@/lib/demo";
import { isCheckinCodeValid } from "@/lib/checkin-code";
import { getUserId, isDemoAccount } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Artist, OpenedCard, Rarity } from "@/lib/types";
import { createWatchToken, readWatchToken } from "@/lib/watch-token";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type QuestReward = {
  points_earned: number;
  points: number;
  streak_days: number;
};

// Codes raised by the functions in supabase/schema.sql.
const ERROR_MESSAGES: Record<string, string> = {
  pack_expired: "Pachetul nu mai este disponibil.",
  pack_sold_out: "Pachetul s-a epuizat.",
  not_enough_points: "Nu ai destule puncte.",
  no_cards_available: "Nu mai sunt carduri în acest pachet.",
  quest_inactive: "Quest-ul nu mai este activ.",
  not_watched_enough: "Nu ai urmărit destul din clip.",
  invalid_checkin_code: "Codul nu este corect.",
  already_redeemed: "Ai revendicat deja recompensa. Reîncarcă pagina ca să vezi codul.",
  out_of_stock: "Recompensa s-a epuizat.",
  missing_required_card: "Îți lipsește cardul cerut.",
  missing_required_rarity: "Îți lipsește un card cu raritatea cerută.",
  already_completed: "Ai făcut deja acest quest azi.",
  no_spare_copy: "Nu mai ai un duplicat liber din acest card.",
  different_rarity: "Poți schimba doar carduri de aceeași raritate.",
  too_many_offers: "Poți avea cel mult 5 oferte deschise.",
  already_owned: "Ai deja acest card.",
  card_sold_out: "Toate exemplarele acestui card au fost date.",
  not_enough_sparks: "Nu ai destule Scântei.",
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

/** Refills the demo account between rehearsals. Refused for everyone else. */
export async function addDemoPoints(): Promise<ActionResult<null>> {
  if (!(await isDemoAccount())) {
    return { ok: false, error: "Doar contul demo poate face asta." };
  }

  const userId = await getUserId();
  const supabase = createAdminClient();
  const profile = await supabase
    .from("profiles")
    .select("points")
    .eq("id", userId)
    .single<{ points: number }>();
  if (profile.error) return fail(profile.error.message);

  // Only writes if the balance is still the one just read, so that a pack opened at
  // the same moment is never refunded.
  const { data, error } = await supabase
    .from("profiles")
    .update({ points: profile.data.points + DEMO_POINTS })
    .eq("id", userId)
    .eq("points", profile.data.points)
    .select("id");
  if (error) return fail(error.message);
  if (data.length === 0) return fail("demo_points_conflict");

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
  proof: { p_seconds_watched?: number; p_checkin_code?: string },
): Promise<ActionResult<QuestReward>> {
  const { data, error } = await createAdminClient().rpc("complete_quest", {
    p_user_id: await getUserId(),
    p_quest_id: questId,
    ...proof,
  });
  if (error) return fail(error.message);

  revalidatePath("/", "layout");
  return { ok: true, data: data as QuestReward };
}

/** For every quest except videos, which the database rejects without watch time. */
export async function completeQuest(
  questId: string,
  checkinCode?: string,
): Promise<ActionResult<QuestReward>> {
  if (checkinCode === undefined) return runCompleteQuest(questId, {});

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
    .select("checkin_code")
    .eq("id", questId)
    .single<{ checkin_code: string | null }>();
  if (quest.error) return fail(quest.error.message);
  return runCompleteQuest(questId, {
    p_checkin_code: quest.data.checkin_code ?? undefined,
  });
}

export async function startWatching(questId: string) {
  return createWatchToken(await getUserId(), questId);
}

export async function completeWatchQuest(
  questId: string,
  token: string,
  secondsWatched: number,
): Promise<ActionResult<QuestReward>> {
  const elapsed = readWatchToken(token, await getUserId(), questId);
  if (elapsed === null || !Number.isFinite(secondsWatched)) {
    return {
      ok: false,
      error: "Sesiunea de vizionare a expirat. Pornește clipul din nou.",
    };
  }
  return runCompleteQuest(questId, {
    p_seconds_watched: Math.max(0, Math.min(Math.floor(secondsWatched), elapsed)),
  });
}
