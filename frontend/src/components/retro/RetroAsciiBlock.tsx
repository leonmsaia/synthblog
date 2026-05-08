type Props = {
  text: string;
  className?: string;
};

/**
 * Bloque ASCII / monospace con borde retro. Contenedor con overflow para no romper el layout.
 */
export function RetroAsciiBlock({ text, className = "" }: Props) {
  const t = text.replace(/\r\n/g, "\n").trimEnd();
  if (t === "") {
    return null;
  }

  return (
    <div
      className={`retro-ascii-block max-w-full overflow-hidden border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] ${className}`.trim()}
    >
      <pre className="retro-ascii-block__pre m-0 max-h-48 overflow-auto whitespace-pre p-1.5 font-mono text-[9px] leading-tight text-[var(--retro-text-primary)] [tab-size:4]">
        {t}
      </pre>
    </div>
  );
}
