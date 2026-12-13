import type { ConcertResult } from "@/lib/artist-dashboard";
import { count } from "@/lib/format";
import {
  estimateTickets,
  getConcertInvoice,
  lei,
  PRICING,
} from "@/lib/pricing";

/** What each finished concert would cost, on both plans. Nothing is charged. */
export function ConcertInvoices({ concerts }: { concerts: ConcertResult[] }) {
  const finished = concerts.filter((concert) => concert.isOver).reverse();
  if (finished.length === 0) {
    return (
      <p className="mt-2 text-sm text-muted">
        Factura apare aici după primul concert încheiat.
      </p>
    );
  }
  return (
    <>
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {finished.map((concert) => (
          <li
            key={concert.id}
            className="grid gap-3 py-5 lg:grid-cols-[1fr_3fr] lg:gap-8"
          >
            <p className="font-medium">
              {concert.city}
              <span className="block text-sm font-normal text-muted">
                {concert.date}
              </span>
            </p>
            <Invoice checkins={concert.checkins ?? 0} />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">
        Biletele sunt estimate: 3 la fiecare 4 check-in-uri, cu{" "}
        {lei(PRICING.ticketPrice)} biletul. În demo nu se fac plăți reale.
      </p>
    </>
  );
}

function Invoice({ checkins }: { checkins: number }) {
  const tickets = estimateTickets(checkins);
  const { isFree, costs, cheaper } = getConcertInvoice(checkins, tickets);

  if (isFree) {
    return (
      <div>
        <h4 className="text-lg font-semibold">Factura concertului</h4>
        <p className="mt-2 w-fit rounded-inner bg-foreground px-3 py-1.5 font-bold text-background">
          Gratuit – garanția FanDeck
        </p>
        <p className="mt-2 text-sm text-muted">
          {count(checkins, "check-in", "check-in-uri")}, sub pragul de{" "}
          {PRICING.guaranteeFans} de fani
        </p>
      </div>
    );
  }

  const lines = [
    {
      plan: "checkin",
      title: "Pe check-in",
      sum: `${count(checkins, "check-in", "check-in-uri")} × ${lei(PRICING.perCheckin)}`,
    },
    {
      plan: "commission",
      title: "Comision",
      sum: `${count(tickets, "bilet", "bilete")} cu codul FanDeck × ${lei(PRICING.ticketPrice)} × 5%`,
    },
  ] as const;

  return (
    <div className="min-w-0">
      <h4 className="text-lg font-semibold">Factura concertului</h4>
      <dl className="mt-2 grid gap-3 sm:grid-cols-2">
        {lines.map(({ plan, title, sum }) => (
          <div
            key={plan}
            className={`rounded-inner border-2 bg-surface p-4 ${cheaper === plan ? "border-foreground" : "border-transparent"}`}
          >
            <dt className="flex justify-between gap-3 text-sm font-medium">
              {title}
              {cheaper === plan && <strong>Mai ieftin</strong>}
            </dt>
            <dd className="mt-1 font-display text-3xl font-black tracking-tight tabular-nums">
              {lei(costs[plan])}
            </dd>
            <dd className="mt-1 text-sm text-muted tabular-nums">{sum}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
