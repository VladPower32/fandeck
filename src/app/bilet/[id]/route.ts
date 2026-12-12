import { NextResponse, type NextRequest } from "next/server";
import { getVisitorId } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Sends the visitor to the shop that sells the concert's tickets. A signed-in fan is
 * counted once per concert, so the artist sees how many fans the app sends there.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/bilet/[id]">,
) {
  const { id } = await params;
  const supabase = createAdminClient();
  const [concert, userId] = await Promise.all([
    supabase
      .from("concerts")
      .select("ticket_url")
      .eq("id", id)
      .maybeSingle<{ ticket_url: string | null }>(),
    getVisitorId(),
  ]);
  const url = concert.data?.ticket_url;

  if (url && userId) {
    const { error } = await supabase
      .from("ticket_clicks")
      .upsert(
        { user_id: userId, concert_id: id },
        { onConflict: "user_id,concert_id", ignoreDuplicates: true },
      );
    // The fan gets to the tickets even when counting fails.
    if (error) console.error("Counting a ticket click failed:", error.message);
  }

  const response = NextResponse.redirect(url ?? new URL("/", request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
