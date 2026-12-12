import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AGE_MS = 6 * 60 * 60 * 1000;

function sign(userId: string, questId: string, startedAt: number) {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(`watch:${userId}:${questId}:${startedAt}`)
    .digest("hex");
}

/** Proof of when a fan pressed play, so a browser cannot claim time that has not passed. */
export function createWatchToken(userId: string, questId: string) {
  const startedAt = Date.now();
  return `${startedAt}.${sign(userId, questId, startedAt)}`;
}

/** Seconds since the token was issued, or null if it is forged or too old. */
export function readWatchToken(token: string, userId: string, questId: string) {
  const [startedAtText, signature = ""] = token.split(".");
  const startedAt = Number(startedAtText);
  const expected = Buffer.from(sign(userId, questId, startedAt));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }
  const elapsed = Date.now() - startedAt;
  return elapsed <= MAX_AGE_MS ? Math.floor(elapsed / 1000) : null;
}
