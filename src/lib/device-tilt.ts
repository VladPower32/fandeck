type Listener = (x: number, y: number) => void;

const RANGE = 22; // degrees of phone tilt for the full effect
const listeners = new Set<Listener>();
let neutral: { beta: number; gamma: number } | undefined;

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

function handleOrientation({ beta, gamma }: DeviceOrientationEvent) {
  // Computers without sensors fire one event with nulls.
  if (beta === null || gamma === null) return;
  neutral ??= { beta, gamma };
  // The neutral position slowly follows the hand, however the phone is held.
  neutral.beta += (beta - neutral.beta) * 0.02;
  neutral.gamma += (gamma - neutral.gamma) * 0.02;
  const x = clamp((gamma - neutral.gamma) / RANGE);
  const y = clamp((beta - neutral.beta) / RANGE);
  listeners.forEach((listener) => listener(x, y));
}

/** Calls the listener with the phone's tilt, from -1 to 1. Silent without sensors. */
export function subscribeToDeviceTilt(listener: Listener) {
  if (listeners.size === 0) {
    window.addEventListener("deviceorientation", handleOrientation);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("deviceorientation", handleOrientation);
    }
  };
}

let hasAsked = false;

/** iPhones only share the tilt after the fan allows it, in response to a tap. */
export function requestDeviceTilt() {
  if (hasAsked || typeof DeviceOrientationEvent === "undefined") return;
  hasAsked = true;
  const { requestPermission } = DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<string>;
  };
  // Refusing is fine: the card still follows the finger.
  requestPermission?.call(DeviceOrientationEvent).catch(() => {});
}
