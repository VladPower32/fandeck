import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QrCode } from "@/components/qr-code";

export const metadata: Metadata = { title: "Check-in" };

const MAX_CODE_LENGTH = 64;

/** Full-screen check-in code, for a laptop or a screen at the venue. */
export default function QrPage({ params }: PageProps<"/qr/[code]">) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-[3vmin] p-[3vmin] text-center">
      <h1 className="text-[clamp(2rem,7vmin,5rem)]">
        Check-in la concert
      </h1>
      <Suspense
        fallback={<div className="size-[58vmin] rounded-card bg-white" />}
      >
        <QrContent params={params} />
      </Suspense>
      <p className="text-[clamp(1rem,2.6vmin,1.75rem)] text-muted">
        Deschide FanDeck → Quests → Scanează codul QR
      </p>
    </main>
  );
}

async function QrContent({ params }: Pick<PageProps<"/qr/[code]">, "params">) {
  const code = decodeURIComponent((await params).code);
  if (code.length > MAX_CODE_LENGTH) notFound();

  return (
    <>
      <QrCode code={code} className="glow-strong size-[58vmin] rounded-card" />
      <p className="font-mono text-[clamp(1.5rem,5vmin,3.5rem)] font-bold break-all text-accent">
        {code}
      </p>
    </>
  );
}
