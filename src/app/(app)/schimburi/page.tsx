import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { CardThumbnail } from "@/components/game-card";
import { PageTransition } from "@/components/page-transition";
import { ListSkeleton } from "@/components/skeleton";
import { TradeButton } from "@/components/trade-button";
import { TradeForm } from "@/components/trade-form";
import { getTrades, type TradeCard, type TradeOffer } from "@/lib/community";

export const metadata: Metadata = { title: "Schimburi" };

export default function TradesPage() {
  return (
    <PageTransition>
      <h1 className="text-[clamp(3rem,15.5vw,4.5rem)]">Schimburi</h1>
      <Suspense fallback={<ListSkeleton blocks={3} className="h-56" />}>
        <Trades />
      </Suspense>
    </PageTransition>
  );
}

async function Trades() {
  const trades = await getTrades();
  if (!trades) {
    return (
      <div className="mt-6">
        <EmptyState
          title="Încă nu e deschis"
          text="Schimburile între fani pornesc în curând."
        />
      </div>
    );
  }

  return (
    <>
      <p className="mt-3 text-muted">
        Un duplicat pe alt card, de aceeași raritate. Un exemplar îți rămâne
        mereu.
      </p>

      <section className="panel mt-6 p-card motion-safe:animate-rise">
        <h2 className="mb-4 text-2xl">Oferă un duplicat</h2>
        <TradeForm cards={trades.cards} />
      </section>

      {trades.mine.length > 0 && (
        <section className="mt-section">
          <h2 className="mb-4 text-4xl">Ofertele tale</h2>
          <ul className="grid gap-4 lg:grid-cols-2">
            {trades.mine.map((offer) => (
              <Offer
                key={offer.id}
                give={offer.given}
                receive={offer.wanted}
                note="Așteaptă un fan care are cardul."
              >
                <TradeButton tradeId={offer.id} kind="cancel" />
              </Offer>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-section">
        <h2 className="mb-4 text-4xl">Oferte de la fani</h2>
        {trades.others.length === 0 ? (
          <EmptyState
            title="Nicio ofertă acum"
            text="Publică tu prima ofertă."
          />
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {trades.others.map((offer) => (
              <Offer
                key={offer.id}
                give={offer.wanted}
                receive={offer.given}
                note={`De la ${offer.username}`}
              >
                <AcceptOffer offer={offer} />
              </Offer>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function AcceptOffer({ offer: { id, wanted } }: { offer: TradeOffer }) {
  if (wanted.spare > 0) return <TradeButton tradeId={id} kind="accept" />;
  return (
    <p className="text-center text-sm text-muted">
      {wanted.owned === 0
        ? `Îți lipsește ${wanted.title}`
        : `Nu ai un duplicat liber de ${wanted.title}`}
    </p>
  );
}

/** Always from the reader's side: what they give on the left, what they get on the right. */
function Offer({
  give,
  receive,
  note,
  children,
}: {
  give: TradeCard;
  receive: TradeCard;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <li className="panel flex flex-col gap-4 p-card">
      <div className="flex items-center gap-3">
        <Side label="Dai" card={give} />
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="size-7 shrink-0 text-accent"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 8h15l-4-4M20 16H5l4 4" />
        </svg>
        <Side label="Primești" card={receive} isNew={receive.owned === 0} />
      </div>
      <p className="truncate text-center text-sm text-muted">{note}</p>
      {children}
    </li>
  );
}

function Side({
  label,
  card,
  isNew = false,
}: {
  label: string;
  card: TradeCard;
  isNew?: boolean;
}) {
  return (
    <div className="min-w-0 flex-1 text-center">
      <p className="mb-2 text-sm text-muted">
        {label}
        {isNew && <span className="font-semibold text-accent"> · nou</span>}
      </p>
      <CardThumbnail {...card} />
    </div>
  );
}
