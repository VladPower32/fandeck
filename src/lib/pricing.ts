/** Proposed prices for the pilot. Nothing is charged: they are only shown and calculated. */
export const PRICING = {
  perCheckin: 1.5,
  commission: 0.05,
  /** Under this many fans at a concert, the artist pays nothing. */
  guaranteeFans: 50,
  perListen: 1,
  minListenMinutes: 2,
  dropPrice: 10_000,
  artistDropShare: 0.7,
  proPerMonth: 499,
  /** The invoices in the dashboard use one ticket price for every concert. */
  ticketPrice: 150,
  /** FanDeck does not sell tickets yet, so invoices estimate them from the check-ins. */
  ticketsPerCheckin: 0.75,
};

export type Plan = "checkin" | "commission";

export type ConcertInvoice = {
  isFree: boolean;
  /** What each plan costs, already 0 when the guarantee applies. */
  costs: Record<Plan, number>;
  /** Null when both cost the same. */
  cheaper: Plan | null;
};

export function getConcertInvoice(
  checkins: number,
  tickets: number,
  ticketPrice: number = PRICING.ticketPrice,
): ConcertInvoice {
  const isFree = checkins < PRICING.guaranteeFans;
  const costs = {
    checkin: isFree ? 0 : checkins * PRICING.perCheckin,
    commission: isFree ? 0 : tickets * ticketPrice * PRICING.commission,
  };
  let cheaper: Plan | null = null;
  if (costs.checkin < costs.commission) cheaper = "checkin";
  if (costs.commission < costs.checkin) cheaper = "commission";
  return { isFree, costs, cheaper };
}

export const estimateTickets = (checkins: number) =>
  Math.round(checkins * PRICING.ticketsPerCheckin);

/** "600 lei", "1,50 lei" */
export function lei(amount: number) {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return `${amount.toLocaleString("ro-RO", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} lei`;
}
