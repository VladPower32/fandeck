import type { ConcertResult, SourceResult } from "@/lib/artist-dashboard";
import { count } from "@/lib/format";
import { SOURCES } from "@/lib/invites";

const headClass = "py-2 pl-3 text-right font-medium align-bottom";
const cellClass = "py-2 pl-3 text-right font-semibold";

const have = (n: number) => (n === 1 ? "a" : "au");

/** How many fans went from the artist's link to the ticket shop and to a concert. */
export function TicketResults({
  sources,
  concerts,
}: {
  sources: SourceResult[];
  concerts: ConcertResult[];
}) {
  const sum = (key: "fans" | "to_tickets" | "at_concert") =>
    sources.reduce((total, source) => total + source[key], 0);
  const fans = sum("fans");
  const toTickets = sum("to_tickets");
  const atConcert = sum("at_concert");

  return (
    <>
      <p className="mt-4 text-lg">
        {fans === 0 ? (
          "Încă n-a venit niciun fan prin linkul tău."
        ) : (
          <>
            Prin linkul tău {have(fans)} venit{" "}
            <strong className="text-glow">{count(fans, "fan", "fani")}</strong>.
            Dintre ei, <strong className="text-glow">{toTickets}</strong>{" "}
            {have(toTickets)} deschis pagina de bilete și{" "}
            <strong className="text-glow">{atConcert}</strong> {have(atConcert)}{" "}
            ajuns apoi la un concert.
          </>
        )}
      </p>
      <div className="mt-5 grid items-start gap-8 lg:grid-cols-2">
        {fans > 0 && (
          <table className="w-full text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 text-left align-bottom font-medium">
                  De unde vin
                </th>
                <th className={headClass}>Fani</th>
                <th className={headClass}>Spre bilete</th>
                <th className={headClass}>La concert</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {sources.map(({ source, fans, to_tickets, at_concert }) => (
                <tr key={source} className="border-t border-border">
                  <th className="py-2 text-left font-medium">
                    {SOURCES[source]}
                  </th>
                  <td className={cellClass}>{fans}</td>
                  <td className={cellClass}>{to_tickets}</td>
                  <td className={cellClass}>{at_concert}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {concerts.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 text-left align-bottom font-medium">
                  Concert, toți fanii
                </th>
                <th className={headClass}>Spre bilete</th>
                <th className={headClass}>Check-in</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {concerts.map(({ id, city, date, to_tickets, checkins }) => (
                <tr key={id} className="border-t border-border">
                  <th className="py-2 text-left font-medium">
                    {city}
                    <span className="block font-normal text-muted">{date}</span>
                  </th>
                  <td className={cellClass}>{to_tickets}</td>
                  <td className={cellClass}>{checkins ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
