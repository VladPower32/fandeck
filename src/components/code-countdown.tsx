"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const RETRY_MS = 3000;

/** Shows how long the code is still valid and asks the server for the next one. */
export function CodeCountdown({
  code,
  msLeft,
  periodMs,
}: {
  code: string;
  msLeft: number;
  periodMs: number;
}) {
  const router = useRouter();
  const [left, setLeft] = useState(msLeft);

  useEffect(() => {
    const end = Date.now() + msLeft;
    let lastRequest = 0;
    const timer = setInterval(() => {
      const now = Date.now();
      setLeft(Math.max(0, end - now));
      // Keeps asking, so a short loss of connection does not freeze the screen.
      if (now >= end && now - lastRequest > RETRY_MS) {
        lastRequest = now;
        router.refresh();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [code, msLeft, router]);

  return (
    <div className="w-[58vmin]">
      <div className="h-[1vmin] overflow-hidden rounded-full bg-surface-raised">
        <div
          className="h-full origin-left bg-(--glow) transition-transform duration-250 ease-linear"
          style={{ transform: `scaleX(${left / periodMs})` }}
        />
      </div>
      <p className="mt-[1.5vmin] text-[clamp(0.875rem,2.2vmin,1.5rem)] text-muted tabular-nums">
        Cod nou în {Math.ceil(left / 1000)} s
      </p>
    </div>
  );
}
