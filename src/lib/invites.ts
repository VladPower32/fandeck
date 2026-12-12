/** Where artists put their link. The source is in the address: /a/nova-rece?s=instagram */
export const SOURCES = {
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  other: "Altundeva",
} as const; // as in artist_referrals in schema.sql

export type Source = keyof typeof SOURCES;

export function toSource(value: unknown): Source {
  return typeof value === "string" && Object.hasOwn(SOURCES, value)
    ? (value as Source)
    : "other";
}

export const invitePath = (slug: string, source: Source) =>
  `/a/${slug}?s=${source}`;
