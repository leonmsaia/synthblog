/** Retro Fotolog-style visit counter (7 digits, zero-padded). */
export function formatPhotologVisitCounter(visits: number): string {
  const n = Number.isFinite(visits) && visits >= 0 ? Math.floor(visits) : 0;
  return String(n).padStart(7, "0");
}
