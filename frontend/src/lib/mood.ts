import type { ProfileMoodKey } from "@/lib/api/types";

/** Small glyphs — not emoji overload. */
export const MOOD_GLYPH: Record<ProfileMoodKey, string> = {
  happy: "☺",
  sad: "☹",
  bored: "…",
  angry: ">:(",
  love: "♥",
  sleepy: "zZ",
  hyper: "★",
  dead_inside: "ø",
};
