/** A count short enough for a button: 999, then 1.2K, 12K, 1.2M. Never rounds up into the next unit. */
export function shortCount(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n < 1000) return String(n);
  const [unit, size] = n < 1_000_000 ? (["K", 1000] as const) : (["M", 1_000_000] as const);
  const value = n / size;
  // One decimal below ten, whole numbers above, always rounded down.
  const shown = value < 10 ? Math.floor(value * 10) / 10 : Math.floor(value);
  return `${shown}${unit}`;
}

/** A button's word with its count, such as "Amen · 1.2K"; the bare word when there are none. */
export function counted(word: string, count: number): string {
  return count > 0 ? `${word} · ${shortCount(count)}` : word;
}
