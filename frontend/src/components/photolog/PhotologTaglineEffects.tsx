import type { ProfileThemeConfig } from "@/lib/api/types";
import { RetroBlinkText, RetroMarquee } from "@/components/retro";
import { defaultProfileThemeConfig } from "@/lib/profile-theme/defaults";

type Props = {
  text: string;
  themeConfig?: ProfileThemeConfig | null;
};

/**
 * Aplica marquesina / parpadeo al tagline según `theme_config` (solo rutas photolog).
 */
export function PhotologTaglineEffects({ text, themeConfig }: Props) {
  const trimmed = text.trim();
  if (trimmed === "") {
    return null;
  }

  const tc = { ...defaultProfileThemeConfig(), ...themeConfig };

  if (tc.enable_marquee) {
    return <RetroMarquee text={trimmed} enableBlink={tc.enable_blink === true} />;
  }

  if (tc.enable_blink) {
    return <RetroBlinkText>{trimmed}</RetroBlinkText>;
  }

  return <>{trimmed}</>;
}
