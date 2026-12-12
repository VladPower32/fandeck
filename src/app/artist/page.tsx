import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard artiști" };

/** A fixed address: the ids in /artist/[id] change whenever the seed is rerun. */
export default function ArtistsPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Dashboard artiști</h1>
      <p className="mt-2 text-muted">Alege un artist din lista de sus.</p>
    </>
  );
}
