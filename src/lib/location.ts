export type Position = {
  latitude: number;
  longitude: number;
  /** How far off the device thinks it may be, in metres. */
  accuracy: number;
};

const ALLOWED_METERS = 300; // from the saved point to the fan: a large venue and its queue
const MAX_SLACK_METERS = 200; // how much of the device's own inaccuracy is forgiven
/** A venue saved less precisely than this would turn away fans who are there. */
export const VENUE_ACCURACY_METERS = 150;

/** Positions come from the browser, so check them before use. */
export function isPosition(value: unknown): value is Position {
  if (typeof value !== "object" || value === null) return false;
  const { latitude, longitude, accuracy } = value as Record<string, unknown>;
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Number.isFinite(accuracy) &&
    Math.abs(latitude as number) <= 90 &&
    Math.abs(longitude as number) <= 180 &&
    (accuracy as number) >= 0
  );
}

/** Whether the fan is at the venue, allowing for an imprecise reading indoors. */
export function isAtVenue(
  fan: Position,
  venue: Pick<Position, "latitude" | "longitude">,
) {
  const slack = Math.min(fan.accuracy, MAX_SLACK_METERS);
  return metersBetween(fan, venue) <= ALLOWED_METERS + slack;
}

/** Great-circle distance (haversine). */
function metersBetween(
  a: Pick<Position, "latitude" | "longitude">,
  b: Pick<Position, "latitude" | "longitude">,
) {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Asks the browser where the device is. Rejects with a message for the user. */
export function locate(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Browserul acesta nu poate da locația."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude, accuracy } }) =>
        resolve({ latitude, longitude, accuracy }),
      (error) =>
        reject(
          new Error(
            error.code === error.PERMISSION_DENIED
              ? "Nu avem voie să vedem locația. Permite-o pentru FanDeck în setările browserului, apoi încearcă din nou."
              : "Nu am găsit locația. Verifică dacă e pornită pe telefon și încearcă din nou.",
          ),
        ),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  });
}
