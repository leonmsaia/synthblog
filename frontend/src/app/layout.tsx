import type { Metadata } from "next";
import { StoragePublicHint } from "@/components/dev/StoragePublicHint";
import { AppPhotologChrome } from "@/components/site/AppPhotologChrome";
import { SiteNavWrapper } from "@/components/site/SiteNavWrapper";
import { TranslationProvider } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "Synthblog — Fotolog-style photo log",
  description: "Classic early-2000s photolog layout tribute",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      {/*
        Tema photolog: `/[username]/*` aplica variables, ancho y escala en `<html>` vía `PhotologDocumentTheme`.
        Rutas globales usan `AppPhotologChrome` + ajustes del usuario (`/api/settings`).
      */}
      <body className="min-h-full">
        <TranslationProvider>
          <AppPhotologChrome />
          <SiteNavWrapper />
          <StoragePublicHint />
          {children}
        </TranslationProvider>
      </body>
    </html>
  );
}
