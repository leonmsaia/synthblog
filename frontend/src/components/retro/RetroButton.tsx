import type { ButtonHTMLAttributes, ReactNode } from "react";

type RetroButtonProps = {
  children: ReactNode;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

/**
 * Rectangular, bordered button — no pill shapes, no soft shadows.
 */
export function RetroButton({
  children,
  className = "",
  type = "button",
  ...props
}: RetroButtonProps) {
  return (
    <button
      type={type}
      className={[
        "inline-flex cursor-pointer items-center justify-center border border-[var(--retro-border)]",
        "bg-[var(--retro-panel-bg)] px-3 py-1 text-[11px] font-bold text-[var(--retro-text)] [border-radius:var(--retro-radius)]",
        "hover:bg-[var(--retro-panel-deep)] active:bg-[#c5ced9]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
