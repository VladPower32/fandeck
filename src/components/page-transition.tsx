import { ViewTransition, type ReactNode } from "react";

const DIRECTIONS = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
};

/**
 * Slides a page in the direction of the tapped tab. Links choose it with
 * transitionTypes; the motion itself is in globals.css. Each page wraps its own
 * content, because layouts never enter or leave.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={DIRECTIONS} exit={DIRECTIONS} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
