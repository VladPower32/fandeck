import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GameCard } from "@/components/game-card";
import { Logo } from "@/components/logo";
import { CollectionSkeleton } from "@/components/skeleton";
import { count } from "@/lib/format";
import { getPublicCollection } from "@/lib/public-collection";

type Props = Pick<PageProps<"/f/[code]">, "params">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await getPublicCollection((await params).code);
  return {
    title: collection ? `Colecția ${collection.username}` : "Colecție",
    description: "Strânge carduri cu artiștii tăi preferați, pe FanDeck.",
    robots: { index: false }, // meant for whoever gets the link
  };
}

/** The page behind a shared link, open to visitors without an account. */
export default function PublicCollectionPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-lg px-page pt-[max(1.5rem,env(safe-area-inset-top))] pb-12 lg:max-w-3xl">
      <Logo className="text-2xl" />
      <Suspense fallback={<CollectionSkeleton />}>
        <PublicCollection params={params} />
      </Suspense>
    </main>
  );
}

async function PublicCollection({ params }: Props) {
  const collection = await getPublicCollection((await params).code);
  if (!collection) notFound();
  const { username, ownedCount, totalCount, best } = collection;

  return (
    <>
      <h1 className="mt-8 text-4xl wrap-anywhere">{username}</h1>
      <p className="mt-2 text-muted">
        {ownedCount === 0
          ? "Abia începe colecția"
          : `Are ${ownedCount} din ${count(totalCount, "card", "carduri")}`}
        {ownedCount > best.length && ". Acestea sunt cele mai rare."}
      </p>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-5">
        {best.map(({ id, ...card }) => (
          <li key={id}>
            <GameCard {...card} />
          </li>
        ))}
      </ul>
      <div className="mt-section">
        <h2 className="text-3xl">Fă-ți și tu colecția</h2>
        <p className="mt-2 text-muted">Primul pachet e gratuit.</p>
        <Link
          href="/signup"
          className="btn btn-primary mt-5 w-full lg:w-fit lg:px-10"
        >
          Începe
        </Link>
      </div>
    </>
  );
}
