/** What an artist can announce, and how it reads after the artist's name. */
export const NEWS_KINDS = {
  song: { label: "Piesă nouă", text: "a scos o piesă nouă", link: "Ascultă" },
  album: { label: "Album nou", text: "are un album nou", link: "Ascultă" },
  concert: {
    label: "Concert",
    text: "anunță un concert",
    link: "Vezi detalii",
  },
  other: { label: "Altă noutate", text: "are o noutate", link: "Vezi detalii" },
} as const;

export type NewsKind = keyof typeof NEWS_KINDS;

export const NEWS_TITLE_LENGTH = 80; // as in artist_news in schema.sql
