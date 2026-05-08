import type { RetroNavItem } from "./RetroHorizontalNav";

/** Default photolog chrome links (Fotolog-era horizontal bar). */
export function defaultFotologNav(username: string): RetroNavItem[] {
  const u = encodeURIComponent(username);
  return [
    { href: "/", label: "Home" },
    { href: "/explore", label: "Explore" },
    { href: "/feed", label: "Feed" },
    { href: `/${u}`, label: "This photolog" },
    { href: `/${u}/guestbook`, label: "Guestbook" },
    { href: "/upload", label: "Upload" },
  ];
}
