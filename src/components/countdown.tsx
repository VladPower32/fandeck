"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Minutes and seconds until a moment; refreshes the page when it is reached. */
export function Countdown({ endsAt }: { endsAt: string }) {
  const router = useRouter();
  // Unknown until mounted, because the server's clock is not the browser's.
  const [seconds, setSeconds] = useState<number>();

  useEffect(() => {
    const end = Date.parse(endsAt);
    const update = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) {
        clearInterval(timer);
        router.refresh();
      }
    };
    const timer = setInterval(update, 1000);
    const first = setTimeout(update);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
    };
  }, [endsAt, router]);

  if (seconds === undefined) return "--:--";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
