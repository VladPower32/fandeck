import { TicketLink } from "@/components/ticket-link";
import type { Concert } from "@/lib/concerts";
import { glow } from "@/lib/glow";
import type { Artist } from "@/lib/types";

/** Concerts by date; with artists, each one is named and coloured. */
export function ConcertList({
  concerts,
  artists,
}: {
  concerts: Concert[];
  artists?: Artist[];
}) {
  return (
    <ul className="divide-y divide-border">
      {concerts.map((concert) => {
        const { id, artist_id, city, venue, when } = concert;
        const artist = artists?.find((a) => a.id === artist_id);
        return (
          <li
            key={id}
            className="flex items-center gap-3 py-3"
            style={artist ? glow(artist.color) : undefined}
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {artist && (
                  <span className="font-semibold text-glow">
                    {artist.name},{" "}
                  </span>
                )}
                {city}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                <span className="inline-block first-letter:uppercase">
                  {when}
                </span>
                , {venue}
              </p>
            </div>
            <TicketLink concert={concert} />
          </li>
        );
      })}
    </ul>
  );
}
