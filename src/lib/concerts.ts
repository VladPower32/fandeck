import "server-only";
import { cache } from "react";
import { dayInRomania, formatMoment } from "@/lib/day";
import { createClient } from "@/lib/supabase/server";

export const CHECKIN_HOURS = 8; // after the start, as in open_concert_day in schema.sql

export type Concert = {
  id: string;
  artist_id: string;
  city: string;
  venue: string;
  ticket_url: string | null;
  /** The concert's calendar day, which its check-in is recorded for. */
  day: string;
  /** "azi, 20:00" */
  when: string;
  /** Fans can check in now. */
  isOpen: boolean;
};

/**
 * The concerts that are not over yet, the nearest first. Null while the database does not
 * have supabase/upgrade.sql.
 */
export const getConcerts = cache(async (): Promise<Concert[] | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("concerts")
    .select("id, artist_id, city, venue, ticket_url, starts_at")
    .gt(
      "starts_at",
      new Date(Date.now() - CHECKIN_HOURS * 60 * 60 * 1000).toISOString(),
    )
    .order("starts_at")
    .overrideTypes<
      (Pick<Concert, "id" | "artist_id" | "city" | "venue" | "ticket_url"> & {
        starts_at: string;
      })[],
      { merge: false }
    >();
  if (error) return null;

  const today = dayInRomania();
  return data.map(({ starts_at, ...concert }) => {
    const day = dayInRomania(0, Date.parse(starts_at));
    return {
      ...concert,
      day,
      when: formatMoment(starts_at),
      isOpen: day <= today,
    };
  });
});
