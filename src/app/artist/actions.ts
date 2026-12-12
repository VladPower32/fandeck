"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/(app)/actions";
import { getArtists } from "@/lib/data";
import { DROP } from "@/lib/drops";
import { canViewDashboards } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

/** Puts a pack on sale for a few minutes. Only for accounts with dashboard access. */
export async function startDrop(
  artistId: string,
): Promise<ActionResult<null>> {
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
