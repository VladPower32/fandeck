import { createShareLink } from "@/app/(app)/actions";

/**
 * Shares the address of the fan's public collection page. Resolves to null when the fan
 * closes the share sheet.
 */
export async function shareCollection(): Promise<"shared" | "copied" | null> {
  const path = await createShareLink();
  const url = window.location.origin + path;
  if (!navigator.share) {
    await navigator.clipboard.writeText(url);
    return "copied";
  }
  try {
    await navigator.share({
      title: "FanDeck",
      text: "Uite ce carduri am strâns!",
      url,
    });
    return "shared";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }
    throw error;
  }
}
