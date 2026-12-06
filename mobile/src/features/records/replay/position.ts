// Expo Router exposes repeated query parameters in order. H3 uses the first.
export function readPosition(
  value: string | string[] | undefined,
  total: number,
) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || /[^0-9]/.test(raw)) return 0;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? Math.min(n, total) : 0;
}
