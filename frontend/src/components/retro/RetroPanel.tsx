import type { ReactNode } from "react";

type RetroPanelProps = {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Slightly darker panel variant */
  variant?: "default" | "muted";
};

/**
 * Caja con borde duro y cabecera tipo Fotolog (ver `.retro-panel` en `globals.css`).
 */
export function RetroPanel({
  title,
  children,
  className = "",
  variant = "default",
}: RetroPanelProps) {
  const root = ["retro-panel", variant === "muted" ? "retro-panel--muted" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={root}>
      {title != null && title !== false && <div className="retro-panel__title">{title}</div>}
      <div className="retro-panel__body">{children}</div>
    </div>
  );
}
