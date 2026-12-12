import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Check-in" };

const MAX_CODE_LENGTH = 64;
const QUIET_ZONE = 4; // empty modules that scanners need around the code

/** Full-screen check-in code, for a laptop or a screen at the venue. */
export default function QrPage({ params }: PageProps<"/qr/[code]">) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-[3vmin] p-[3vmin] text-center">
      <h1 className="text-[clamp(1.5rem,5vmin,3.5rem)] font-bold">
        Check-in la concert
      </h1>
      <Suspense
        fallback={<div className="size-[60vmin] rounded-3xl bg-white" />}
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

  const { modules } = QRCode.create(code, { errorCorrectionLevel: "M" });
  const size = modules.size + QUIET_ZONE * 2;
  let path = "";
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (modules.get(row, column)) {
        path += `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
      }
    }
  }

  return (
    <>
      <svg
        role="img"
        aria-label={`Cod QR pentru ${code}`}
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="crispEdges"
        className="size-[60vmin] rounded-3xl bg-white"
      >
        <path d={path} fill="#000" />
      </svg>
      <p className="font-mono text-[clamp(1.5rem,5vmin,3.5rem)] font-bold break-all text-accent">
        {code}
      </p>
    </>
  );
}
