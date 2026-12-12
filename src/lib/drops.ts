import type { Pack } from "@/lib/types";

/** A live drop: a pack of one artist that is only on sale for a few minutes. */
export const DROP = { minutes: 10, packs: 100, cost: 100 };

/** How long a finished drop stays in the shop, so that it does not just vanish. */
const FAREWELL_MS = 10 * 60 * 1000;

export const isExpired = (pack: Pack) =>
  pack.ends_at !== null && Date.parse(pack.ends_at) <= Date.now();

/** The packs for the shop: live drops first, long finished ones left out. */
export function getShopPacks(packs: Pack[]) {
  return packs
    .filter(
      ({ ends_at }) =>
        ends_at === null || Date.parse(ends_at) > Date.now() - FAREWELL_MS,
    )
    .sort((a, b) => rank(a) - rank(b));
}

function rank(pack: Pack) {
  if (pack.ends_at === null) return 1;
  return isExpired(pack) ? 2 : 0;
}
