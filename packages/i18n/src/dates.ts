// Somali dates with fixed month names. The Workers runtime has no Somali
// locale data, and each phone's ICU differs, so Intl cannot be relied on.
export const SOMALI_MONTHS = [
  "Jannaayo",
  "Febraayo",
  "Maarso",
  "Abriil",
  "Maayo",
  "Juun",
  "Luulyo",
  "Ogosto",
  "Sebteembar",
  "Oktoobar",
  "Noofeembar",
  "Diseembar",
] as const;

/** "7 Diseembar 2026", or "7 Diseembar 2026, 14:05" with the time. */
export function formatSomaliDate(
  instant: number | Date,
  {
    time = false,
    timeZone = "UTC",
  }: { time?: boolean; timeZone?: "UTC" | "local" } = {},
): string {
  const date = new Date(instant);
  const utc = timeZone === "UTC";
  const day = utc ? date.getUTCDate() : date.getDate();
  const month = utc ? date.getUTCMonth() : date.getMonth();
  const year = utc ? date.getUTCFullYear() : date.getFullYear();
  const text = `${day} ${SOMALI_MONTHS[month]} ${year}`;
  if (!time) return text;
  const hours = utc ? date.getUTCHours() : date.getHours();
  const minutes = utc ? date.getUTCMinutes() : date.getMinutes();
  return `${text}, ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
