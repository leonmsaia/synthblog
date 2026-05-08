"use client";

import { useEffect } from "react";

/**
 * Very light sparkle trail (disabled on coarse pointers / reduced motion).
 */
export function RetroCursorTrail({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    if (window.matchMedia("(pointer: coarse)").matches) {
      return;
    }

    let frame = 0;
    let last = 0;
    const container = document.createElement("div");
    container.setAttribute("aria-hidden", "true");
    container.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;";
    document.body.appendChild(container);

    const glyphs = ["✦", "·", "✧", "*"];
    let n = 0;

    function spark(x: number, y: number) {
      if (n > 14) {
        return;
      }
      n += 1;
      const el = document.createElement("span");
      el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      el.style.cssText = [
        "position:absolute",
        `left:${x}px`,
        `top:${y}px`,
        "font-size:10px",
        "line-height:1",
        "color:rgba(200,200,255,0.85)",
        "text-shadow:0 0 2px #fff",
        "pointer-events:none",
        "transition:opacity 0.55s ease-out, transform 0.55s ease-out",
        "transform:translate(-50%,-50%) scale(1)",
      ].join(";");
      container.appendChild(el);
      requestAnimationFrame(() => {
        el.style.opacity = "0";
        el.style.transform = "translate(-50%,-120%) scale(0.6)";
      });
      window.setTimeout(() => {
        el.remove();
        n = Math.max(0, n - 1);
      }, 600);
    }

    function onMove(ev: MouseEvent) {
      const now = performance.now();
      if (now - last < 45) {
        return;
      }
      last = now;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => spark(ev.clientX, ev.clientY));
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame);
      container.remove();
    };
  }, [enabled]);

  return null;
}
