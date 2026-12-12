"use client";

import { motion } from "framer-motion";
import { useRef, useState, type PointerEvent } from "react";
import { PackArt } from "@/components/pack-art";
import {
  DEFAULT_TEAR,
  canTear,
  distance,
  tear,
  toPoint,
  type Point,
} from "@/lib/tear";

type TearablePackProps = {
  name: string;
  color: string;
  /** Called once the two pieces are out of the way. */
  onTorn: () => void;
};

/** A sealed pack that rips along whatever line the fan draws across it. */
export function TearablePack({ name, color, onTorn }: TearablePackProps) {
  const packRef = useRef<HTMLDivElement>(null);
  const strokeRef = useRef<Point[] | null>(null);
  const [stroke, setStroke] = useState<Point[]>([]);
  const [pieces, setPieces] = useState<ReturnType<typeof tear>>();
  const [isTooShort, setIsTooShort] = useState(false);

  function addPoint(event: PointerEvent) {
    const points = strokeRef.current;
    const box = packRef.current?.getBoundingClientRect();
    if (!points || !box) return;
    const point = toPoint(event.clientX, event.clientY, box);
    const last = points.at(-1);
    if (last && distance(last, point) < 2) return;
    points.push(point);
    setStroke([...points]);
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (pieces || strokeRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    strokeRef.current = [];
    setIsTooShort(false);
    addPoint(event);
  }

  function finish() {
    const points = strokeRef.current;
    if (!points) return;
    strokeRef.current = null;
    setStroke([]);
    if (canTear(points)) setPieces(tear(points));
    else setIsTooShort(true);
  }

  function cancel() {
    strokeRef.current = null;
    setStroke([]);
  }

  const art = <PackArt name={name} color={color} />;

  return (
    <>
      {/* The padding lets a stroke start beside the pack. */}
      <div
        className={`w-full touch-none p-8 select-none ${pieces ? "" : "cursor-grab active:cursor-grabbing"}`}
        onPointerDown={start}
        onPointerMove={addPoint}
        onPointerUp={finish}
        onPointerCancel={cancel}
      >
        <div
          ref={packRef}
          className="relative mx-auto w-[min(15rem,36dvh)]"
        >
          {pieces ? (
            <>
              <motion.div
                className="absolute inset-0 -z-10 rounded-full bg-[color-mix(in_oklab,var(--glow)_50%,white)] blur-3xl"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: [0, 0.8, 0], scale: 1.3 }}
                transition={{ duration: 1.1 }}
              />
              {pieces.clipPaths.map((clipPath, i) => {
                const side = i === 0 ? 1 : -1;
                return (
                  <motion.div
                    key={i}
                    className={i === 0 ? "" : "absolute inset-0"}
                    animate={{
                      x: `${pieces.direction.x * side * 90}%`,
                      y: `${pieces.direction.y * side * 70}%`,
                      rotate: side * 16,
                      opacity: [1, 1, 0],
                    }}
                    transition={{ duration: 1, ease: "easeIn" }}
                    onAnimationComplete={i === 0 ? onTorn : undefined}
                  >
                    <div style={{ clipPath }}>{art}</div>
                  </motion.div>
                );
              })}
            </>
          ) : (
            <>
              <div className="glow-strong rounded-[6%]">{art}</div>
              {stroke.length > 0 ? (
                <svg
                  aria-hidden
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible drop-shadow-[0_0_8px_white]"
                  fill="none"
                  stroke="white"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline
                    points={stroke.map((p) => `${p.x},${p.y}`).join(" ")}
                    strokeWidth={5}
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : (
                // Shows the gesture
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-[8%] top-[16%]"
                  animate={{ x: ["0%", "90%"], opacity: [0, 1, 1, 0] }}
                  transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    repeatDelay: 0.7,
                  }}
                >
                  <span className="block size-5 rounded-full bg-white shadow-[0_0_18px_6px_white]" />
                </motion.div>
              )}
            </>
          )}
        </div>
      </div>

      <p role="status" className="min-h-12 text-center">
        {!pieces && (
          <>
            <span className="font-semibold">
              {isTooShort
                ? "Trage mai mult ca să se rupă"
                : "Trage cu degetul peste pachet ca să-l rupi"}
            </span>
            <span className="block text-sm text-muted">
              Drept, din mijloc, șerpuit: cum vrei tu
            </span>
          </>
        )}
      </p>
      <button
        type="button"
        onClick={() => setPieces(tear(DEFAULT_TEAR))}
        className={`h-12 px-6 text-sm font-medium text-muted ${pieces ? "invisible" : ""}`}
      >
        Rupe-l pentru mine
      </button>
    </>
  );
}
