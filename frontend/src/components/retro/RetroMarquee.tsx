import { RetroBlinkText } from "./RetroBlinkText";

type Props = {
  text: string;
  /** Si true, el texto dentro de cada segmento usa `RetroBlinkText`. */
  enableBlink?: boolean;
  className?: string;
};

/**
 * Marquesina horizontal CSS (sin `<marquee>`). Altura máx. 24px; bucle con segmento duplicado.
 */
export function RetroMarquee({ text, enableBlink = false, className = "" }: Props) {
  const trimmed = text.trim();
  if (trimmed === "") {
    return null;
  }

  const segment = enableBlink ? (
    <RetroBlinkText>{trimmed}</RetroBlinkText>
  ) : (
    trimmed
  );

  return (
    <div
      className={`retro-marquee relative max-h-[24px] min-h-[18px] w-full max-w-full min-w-0 overflow-hidden ${className}`.trim()}
    >
      <div className="retro-marquee__track flex w-max">
        <span className="retro-marquee__segment inline-block whitespace-nowrap px-3 text-left">{segment}</span>
        <span className="retro-marquee__segment inline-block whitespace-nowrap px-3 text-left" aria-hidden="true">
          {segment}
        </span>
      </div>
    </div>
  );
}
