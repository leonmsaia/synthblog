import type { PhotologActivity } from "@/lib/api/types";
import type { Dictionary, DictionaryKey } from "@/lib/i18n/types";

/** Human-readable “alive photolog” line for retro UI (uses i18n keys under `photolog.activity`). */
export function photologActivityLine(
  t: (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>) => string,
  activity: PhotologActivity | undefined,
): string {
  if (!activity) {
    return t("photolog.activity.quiet");
  }
  const { level, seconds_since: sec } = activity;
  if (level === "quiet" || sec == null) {
    return t("photolog.activity.quiet");
  }
  if (level === "today") {
    return t("photolog.activity.today");
  }
  const hours = Math.floor(sec / 3600);
  if (level === "active") {
    return t("photolog.activity.hoursAgo", { count: Math.max(1, hours) });
  }
  const days = Math.floor(sec / 86400);
  return t("photolog.activity.daysAgo", { count: Math.max(1, days) });
}
