import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Id of the signed-in fan, from the verified token. Redirects guests to login. */
export const getUserId = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");
  return data.claims.sub;
});

/**
 * Whether the signed-in user may see the artist dashboards. The flag lives in
 * app_metadata, which users cannot change themselves. It is read from the database
 * rather than the token, so granting or revoking it works at once.
 */
export const canViewDashboards = cache(async () => {
  const userId = await getUserId();
  const { data, error } = await createAdminClient().auth.admin.getUserById(userId);
  if (error) {
    console.error("Dashboard permission check failed:", error.message);
    return false;
  }
  return data.user.app_metadata.can_view_dashboards === true;
});
