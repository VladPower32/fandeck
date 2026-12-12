"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const INTERVAL_MS = 15_000;

/** Keeps the page current while it is on screen, so that a live drop just appears. */
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      // An open dialog is a pack being opened: nothing may change under it.
      if (
        document.visibilityState === "visible" &&
        !document.querySelector("dialog[open]")
      ) {
        router.refresh();
      }
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [router]);

  return null;
}
