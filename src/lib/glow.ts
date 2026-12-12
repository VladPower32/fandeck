import type { CSSProperties } from "react";

/** Lights an element, and everything inside it, in the given colour. */
export function glow(color: string) {
  return { "--glow": color } as CSSProperties;
}
