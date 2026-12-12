"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { useEffect, useRef } from "react";
import { points as formatPoints } from "@/lib/format";
import { MAX_POINTS } from "@/lib/points";

/** The balance in the header. It counts up, with a small pop, when points are earned. */
export function PointsPill({ points }: { points: number }) {
  const value = useMotionValue(points);
  const text = useTransform(value, (n) => `${Math.round(n)}/${MAX_POINTS}`);
  const scale = useMotionValue(1);
  const isMotionReduced = useReducedMotion();
  const previous = useRef(points);

  useEffect(() => {
    const hasGrown = points > previous.current;
    previous.current = points;
    if (!hasGrown || isMotionReduced) {
      value.set(points);
      return;
    }
    const counting = animate(value, points, { duration: 1.2, ease: "easeOut" });
    const pop = animate(scale, [1, 1.14, 1], { duration: 0.5 });
    return () => {
      counting.stop();
      pop.complete();
    };
  }, [points, value, scale, isMotionReduced]);

  return (
    <motion.p
      style={{ scale }}
      className="rounded-full border border-accent/30 bg-surface px-3.5 py-1.5 text-sm font-bold text-accent tabular-nums"
    >
      <motion.span aria-hidden>{text}</motion.span>
      <span className="sr-only">
        {formatPoints(points)} din {MAX_POINTS}
      </span>
    </motion.p>
  );
}
