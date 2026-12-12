"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { redeemReward } from "@/app/(app)/actions";

type RewardClaimProps = {
  rewardId: string;
  isUnlocked: boolean;
  isSoldOut: boolean;
  /** The server-rendered code, once the reward has been redeemed. */
  ticket: ReactNode;
};

export function RewardClaim({
  rewardId,
  isUnlocked,
  isSoldOut,
  ticket,
}: RewardClaimProps) {
  const ticketRef = useRef<HTMLDivElement>(null);
  const hasJustClaimed = useRef(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const isRedeemed = ticket !== null;
  const isMotionReduced = useReducedMotion();

  useEffect(() => {
    if (isRedeemed && hasJustClaimed.current) {
      hasJustClaimed.current = false;
      ticketRef.current?.scrollIntoView({
        block: "center",
        behavior: isMotionReduced ? "auto" : "smooth",
      });
    }
  }, [isRedeemed, isMotionReduced]);

  function claim() {
    setError(undefined);
    startTransition(async () => {
      const result = await redeemReward(rewardId);
      if (result.ok) hasJustClaimed.current = true;
      else setError(result.error);
    });
  }

  let label = "Revendică";
  if (isPending) label = "Se revendică…";
  else if (isSoldOut) label = "Epuizat";
  else if (!isUnlocked) label = "Blocat";

  return (
    <div ref={ticketRef} role="status">
      {ticket ? (
        <motion.div
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
        >
          {ticket}
        </motion.div>
      ) : (
        <button
          type="button"
          onClick={claim}
          disabled={isPending || isSoldOut || !isUnlocked}
          className="btn btn-primary w-full"
        >
          {label}
        </button>
      )}
      {error && !isRedeemed && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
