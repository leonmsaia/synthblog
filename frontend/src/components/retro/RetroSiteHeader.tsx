import type { ReactNode } from "react";

type RetroSiteHeaderProps = {
  /** Brand / photolog logo area (left) */
  logo: ReactNode;
  /** Optional right cell (e.g. tagline, “free photolog”) */
  trailing?: ReactNode;
  /** When false, omit outer border (use inside `FotologTemplate` chrome). */
  bordered?: boolean;
};

/**
 * Top header row — table layout, #f0f0f0 bar (Fotolog / early-2000s sites).
 */
export function RetroSiteHeader({ logo, trailing, bordered = true }: RetroSiteHeaderProps) {
  const edge = bordered
    ? "border border-[var(--retro-border)]"
    : "border-0";

  return (
    <table className={`mb-0 w-full border-collapse bg-[var(--retro-panel-bg)] ${edge}`.trim()}>
      <tbody>
        <tr>
          <td className="px-2 py-1 align-middle">{logo}</td>
          <td className="px-2 py-1 text-right align-middle text-[10px] text-[var(--retro-muted)]">
            {trailing}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
