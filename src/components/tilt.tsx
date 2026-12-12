"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { requestDeviceTilt, subscribeToDeviceTilt } from "@/lib/device-tilt";

function point(element: HTMLElement, x: number, y: number) {
  element.style.setProperty("--mx", x.toFixed(3));
  element.style.setProperty("--my", y.toFixed(3));
}

/**
 * Leans its content towards the pointer, or with the phone when nothing touches it.
 * It only sets --mx and --my (-1 to 1); globals.css turns them into the tilt and the
 * hologram. Cards out of view get no updates and no animation.
 */
export function Tilt({
  isHolo,
  children,
}: {
  isHolo: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isPointed = useRef(false);
  const isMotionReduced = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || isMotionReduced) return;

    let isVisible = false;
    const observer = new IntersectionObserver((entries) => {
      isVisible = entries[entries.length - 1].isIntersecting;
      element.toggleAttribute("data-live", isVisible);
    });
    observer.observe(element);

    const unsubscribe = subscribeToDeviceTilt((x, y) => {
      if (isVisible && !isPointed.current) point(element, x, y);
    });
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [isMotionReduced]);

  function follow(event: PointerEvent<HTMLDivElement>) {
    if (isMotionReduced) return;
    isPointed.current = true;
    const box = event.currentTarget.getBoundingClientRect();
    point(
      event.currentTarget,
      ((event.clientX - box.left) / box.width) * 2 - 1,
      ((event.clientY - box.top) / box.height) * 2 - 1,
    );
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    isPointed.current = false;
    point(event.currentTarget, 0, 0);
  }

  return (
    <div
      ref={ref}
      data-holo={isHolo || undefined}
      className="tilt-scope touch-pan-y"
      onPointerDown={follow}
      onPointerMove={follow}
      onPointerLeave={release}
      onPointerCancel={release}
      onClick={(event) => {
        // Never interrupts a pack opening with the iPhone permission prompt.
        if (!event.currentTarget.closest("dialog")) requestDeviceTilt();
      }}
    >
      <div className="tilt">{children}</div>
    </div>
  );
}
