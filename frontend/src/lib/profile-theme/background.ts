import type { ProfilePhotologBackgroundType } from "@/lib/api/types";

/** Payload de fondo inyectado en el JSON del tema (SSR + cliente). */
export type PhotologBackgroundPayload = {
  type: ProfilePhotologBackgroundType;
  color: string;
  imageUrl: string | null;
};

const GLITTER_CLASS = "retro-photolog-glitter";

function needsImageBackground(bg: PhotologBackgroundPayload): boolean {
  if (bg.imageUrl == null || bg.imageUrl === "") {
    return false;
  }
  return bg.type !== "color";
}

/**
 * Aplica fondo de página al elemento (color sólido vía variables CSS; imágenes aquí).
 * `glitter` añade clase con animación de `background-position` (ver `globals.css`).
 */
export function applyPhotologBackgroundToElement(el: HTMLElement, background: PhotologBackgroundPayload): void {
  el.classList.remove(GLITTER_CLASS);

  if (!needsImageBackground(background)) {
    el.style.backgroundImage = "";
    el.style.backgroundRepeat = "";
    el.style.backgroundSize = "";
    el.style.backgroundAttachment = "";
    el.style.backgroundColor = "";
    return;
  }

  if (background.type === "glitter") {
    el.classList.add(GLITTER_CLASS);
  }

  const repeat: "repeat" | "repeat-x" | "repeat-y" =
    background.type === "repeat-x"
      ? "repeat-x"
      : background.type === "repeat-y"
        ? "repeat-y"
        : "repeat";

  el.style.backgroundColor = background.color;
  el.style.backgroundImage = `url(${JSON.stringify(background.imageUrl)})`;
  el.style.backgroundRepeat = repeat;
  el.style.backgroundSize = "auto";
  /* `fixed` breaks badly on many mobile browsers; keep scroll on small viewports. */
  const narrow =
    typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;
  el.style.backgroundAttachment =
    background.type === "glitter" || narrow ? "scroll" : "fixed";
}

export function clearPhotologBackgroundInline(el: HTMLElement): void {
  el.classList.remove(GLITTER_CLASS);
  el.style.backgroundImage = "";
  el.style.backgroundRepeat = "";
  el.style.backgroundSize = "";
  el.style.backgroundAttachment = "";
  el.style.backgroundColor = "";
}
