import type { ProfileDividerStyle } from "@/lib/api/types";

const PATTERNS: Record<Exclude<ProfileDividerStyle, "none">, string> = {
  stars: "· ✦ · ✦ · ✦ · ✦ · ✦ · ✦ ·",
  hearts: "· ♥ · ♥ · ♥ · ♥ · ♥ · ♥ ·",
  cyber: "·--=≡≡≡=--·--=≡≡≡=--·--=≡≡≡=--·",
  glitter_line: "· * · * · * · * · * · * · * ·",
};

export function RetroProfileDivider({ style }: { style: ProfileDividerStyle | undefined }) {
  if (!style || style === "none") {
    return null;
  }
  const line = PATTERNS[style];
  return (
    <p
      className="my-1.5 select-none overflow-hidden text-center font-mono text-[9px] leading-none tracking-tight text-[var(--retro-muted)]"
      aria-hidden
    >
      {line}
    </p>
  );
}
