import type { Concert } from "@/lib/concerts";

/** Opens the page where the concert's tickets are sold, if the artist added one.
 * Goes through /bilet/<id>, which counts the fan. */
export function TicketLink({ concert }: { concert: Concert }) {
  if (!concert.ticket_url) return null;
  return (
    <a
      href={`/bilet/${concert.id}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Cumpără bilet la concertul din ${concert.city}, ${concert.when} (se deschide alt site)`}
      className="btn btn-secondary shrink-0 px-4 text-sm"
    >
      Cumpără bilet
    </a>
  );
}
