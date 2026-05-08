import type { ReactNode } from "react";

type RetroMainColumnProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Semantic wrapper for the central photo column (inside the dark well).
 */
export function RetroMainColumn({ children, className = "" }: RetroMainColumnProps) {
  return <div className={`min-w-0 ${className}`.trim()}>{children}</div>;
}
