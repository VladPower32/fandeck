import "server-only";
import { createHmac } from "node:crypto";

const PERIOD_MS = 30_000;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // without I, O, 0 and 1
const LENGTH = 6;

function codeFor(questId: string, period: number) {
  const digest = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(`checkin:${questId}:${period}`)
    .digest();
  return Array.from(
    digest.subarray(0, LENGTH),
    (byte) => ALPHABET[byte % ALPHABET.length],
  ).join("");
}

/** The code to show at the venue now, and how long until the next one. */
export function getCheckinCode(questId: string) {
  const now = Date.now();
  return {
    code: codeFor(questId, Math.floor(now / PERIOD_MS)),
    msLeft: PERIOD_MS - (now % PERIOD_MS),
    periodMs: PERIOD_MS,
  };
}

/** Also accepts the previous code, so a scan just before the change still counts. */
export function isCheckinCodeValid(questId: string, code: string) {
  const period = Math.floor(Date.now() / PERIOD_MS);
  const sent = code.trim().toUpperCase();
  return sent === codeFor(questId, period) || sent === codeFor(questId, period - 1);
}
