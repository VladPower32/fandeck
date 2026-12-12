export const USERNAME_HINT = "3-20 litere mici, cifre, punct sau _";

/** The name in the form it is saved in, or null when it is not allowed. */
export function parseUsername(value: unknown) {
  const name = String(value ?? "")
    .trim()
    .toLowerCase();
  return /^[a-z0-9_.]{3,20}$/.test(name) ? name : null;
}

/** The name that handle_new_user in schema.sql gives until the fan chooses one. */
export const isDefaultUsername = (name: string) =>
  /^fan_[0-9a-f]{12}$/.test(name);
