"use client";

import { motion } from "framer-motion";
import { useRef, useState, type PointerEvent } from "react";
import { PackArt } from "@/components/pack-art";
import { glow } from "@/lib/glow";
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
  /** Colour of the light inside; undefined while the server is still opening the pack. */
  burstColor: string | undefined;
  /** Called once the two pieces are out of the way. */
  onTorn: () => void;
};

const TREMBLE = {
  rotate: [0, -2, 2.5, -3, 3, -3, 2.5, -2, 0],
  x: [0, -3, 4, -5, 5, -5, 4, -3, 0],
};
const SPARKS = 24;

/** A sealed pack that trembles, then rips along whatever line the fan draws across it. */
export function TearablePack({
  name,
  color,
  burstColor,
  onTorn,
}: TearablePackProps) {
  const packRef = useRef<HTMLDivElement>(null);
  const strokeRef = useRef<Point[] | null>(null);
  const [stroke, setStroke] = useState<Point[]>([]);
  const [pieces, setPieces] = useState<ReturnType<typeof tear>>();
  const [hasTrembled, setHasTrembled] = useState(false);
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

  // A quick tear waits for the trembling to end and for the cards to arrive.
  const isBursting = pieces && hasTrembled && burstColor;
  const isWaiting = pieces && hasTrembled && !burstColor;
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
        <div ref={packRef} className="relative mx-auto w-[min(15rem,36dvh)]">
          {isBursting ? (
            <>
              <LightBurst color={burstColor} />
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
            <motion.div
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
            >
              <motion.div
                // Starts over only after the first trembling, which must run to its end.
                key={isWaiting ? "waiting" : "arriving"}
                className="glow-strong rounded-[6%]"
                animate={TREMBLE}
                transition={{ duration: 1, repeat: isWaiting ? Infinity : 0 }}
                onAnimationComplete={() => setHasTrembled(true)}
              >
                {art}
              </motion.div>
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
                hasTrembled &&
                !pieces && (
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
                )
              )}
            </motion.div>
          )}
        </div>
      </div>

      <p role="status" className="min-h-12 text-center">
        {hasTrembled && !pieces && (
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

/** An explosion of light from the torn pack, in the colour of its rarest card. */
function LightBurst({ color }: { color: string }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 grid place-items-center"
      style={glow(color)}
    >
      <motion.div
        className="col-start-1 row-start-1 size-80 rounded-full bg-[radial-gradient(closest-side,white,var(--glow)_35%,transparent)]"
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: 3.5, opacity: [0, 1, 0.9, 0] }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
      {Array.from({ length: SPARKS }, (_, i) => {
        const angle = (i / SPARKS) * 2 * Math.PI;
        const reach = 170 + ((i * 7) % 10) * 14;
        return (
          <motion.span
            key={i}
            className="col-start-1 row-start-1 size-2.5 rounded-full bg-(--glow) shadow-[0_0_14px_4px_var(--glow)]"
            initial={{ x: 0, y: 0, opacity: 1 }}
            animate={{
              x: Math.round(Math.cos(angle) * reach),
              y: Math.round(Math.sin(angle) * reach),
              scale: 0.3,
              opacity: 0,
            }}
            transition={{ duration: 0.95, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}
