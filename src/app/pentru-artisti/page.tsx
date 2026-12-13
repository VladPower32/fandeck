import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { PricingCalculator } from "@/components/pricing-calculator";
import { glow } from "@/lib/glow";
import { lei, PRICING } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Prețuri pentru artiști",
  description: "Intri gratuit. Plătești doar când vin fanii.",
};

const FREE = [
  "Pagina ta de artist",
  "Cardurile tale de colecție",
  "Linkul pentru bio",
  "Quest-urile pentru fani",
  "Dashboardul de bază",
];

const PRO = [
  "Exportul celor mai fideli fani",
  "Analiză pe orașe, pentru turneu",
  "Drop-uri live nelimitate",
];

const bigPriceClass =
  "font-display text-6xl leading-none font-black tracking-tight";

export default function ForArtistsPage() {
  return (
    <div
      className="mx-auto w-full max-w-6xl px-6 py-6"
      style={glow("var(--color-rarity-legendary)")}
    >
      <header className="flex items-center justify-between gap-4">
        <Link href="/">
          <Logo className="text-2xl" />
        </Link>
        <Link
          href="/artist"
          className="flex h-11 items-center text-sm font-medium underline underline-offset-4"
        >
          Dashboardul artistului
        </Link>
      </header>

      <main className="pb-12">
        <section className="poster -mx-6 mt-6 grid gap-8 px-6 py-10 sm:mx-0 sm:rounded-card sm:p-12 lg:grid-cols-[3fr_2fr] lg:items-end lg:gap-16">
          <h1 className="text-[clamp(3rem,14vw,6.5rem)]">
            Intri gratuit. Plătești doar când vin fanii.
          </h1>
          <div>
            <h2 className="text-2xl">Gratuit, de la început</h2>
            <ul className="mt-3">
              {FREE.map((item) => (
                <li
                  key={item}
                  className="border-t border-foreground/25 py-2.5 font-medium"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-5xl">La concerte, alegi un plan</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-card bg-surface p-6 sm:p-8">
              <h3 className="text-2xl">Pe check-in</h3>
              <p className={`mt-4 ${bigPriceClass}`}>
                {lei(PRICING.perCheckin)}
              </p>
              <p className="mt-3 max-w-prose">
                Pentru fiecare fan care scanează codul QR FanDeck la intrare.
                Fără abonament.
              </p>
            </div>
            <div className="rounded-card bg-surface p-6 sm:p-8">
              <h3 className="text-2xl">Comision</h3>
              <p className={`mt-4 ${bigPriceClass}`}>5%</p>
              <p className="mt-3 max-w-prose">
                Din valoarea biletelor vândute cu codul FanDeck. Check-in-urile
                sunt gratuite.
              </p>
            </div>
          </div>
          <div className="panel mt-4 p-6 sm:px-10 sm:py-8">
            <h3 className="text-3xl">Garanția FanDeck</h3>
            <p className="mt-2 max-w-prose text-lg">
              Dacă la un concert vin prin FanDeck mai puțin de{" "}
              {PRICING.guaranteeFans} de fani, concertul e gratuit. Plătești
              doar dacă am adus oameni.
            </p>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-5xl">Între concerte</h2>
          <div className="mt-6 grid gap-x-12 md:grid-cols-3">
            <Offer
              title="Campanie de lansare"
              price={`${PRICING.perListen} leu`}
              unit="pe ascultare verificată"
            >
              Alegi bugetul pentru piesa nouă. Plătești doar ascultările de
              minimum {PRICING.minListenMinutes} minute, făcute de fani cu cont.
              Campania se oprește când se termină bugetul.
            </Offer>
            <Offer
              title="Drop-uri sponsorizate"
              price="70%"
              unit="din sumă e a ta"
            >
              Un brand plătește drop-ul, iar FanDeck păstrează 30%. Aici
              câștigi, nu plătești.
            </Offer>
            <Offer
              title="FanDeck Pro"
              price={lei(PRICING.proPerMonth)}
              unit="pe lună"
            >
              <ul className="list-disc pl-5">
                {PRO.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Offer>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-5xl">Calculează luna ta</h2>
          <PricingCalculator />
        </section>

        <p className="mt-16 text-sm text-muted">
          Prețuri propuse pentru pilot. În demo nu se fac plăți reale.
        </p>
      </main>
    </div>
  );
}

function Offer({
  title,
  price,
  unit,
  children,
}: {
  title: string;
  price: string;
  unit: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t-2 border-foreground py-6">
      <h3 className="text-2xl">{title}</h3>
      <p className={`mt-4 ${bigPriceClass}`}>{price}</p>
      <p className="mt-1 font-medium">{unit}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}
