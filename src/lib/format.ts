/** Romanian count: "1 zi", "12 zile", "20 de zile". */
export function count(n: number, one: string, many: string) {
  if (n === 1) return `1 ${one}`;
  const lastTwo = n % 100;
  const needsDe = n !== 0 && (lastTwo === 0 || lastTwo >= 20);
  return `${n.toLocaleString("ro-RO")} ${needsDe ? "de " : ""}${many}`;
}

export const points = (n: number) => count(n, "punct", "puncte");
export const sparks = (n: number) => count(n, "Scânteie", "Scântei");
export const days = (n: number) => count(n, "zi", "zile");
