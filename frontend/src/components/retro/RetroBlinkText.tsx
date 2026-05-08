import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

/**
 * Parpadeo solo CSS (sin timers). Respeta `prefers-reduced-motion`.
 * Uso previsto: frases cortas (tagline, enlace “ver guestbook”).
 */
export function RetroBlinkText({ children, className = "" }: Props) {
  return (
    <span className={`retro-blink-text inline-block max-w-full truncate align-middle ${className}`.trim()}>
      {children}
    </span>
  );
}
