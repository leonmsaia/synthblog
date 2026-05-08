import { PhotologDocumentTheme } from "@/components/photolog/PhotologDocumentTheme";
import { getProfile } from "@/lib/api/endpoints";
import { getTokenFromCookies } from "@/lib/api/session";
import { photologThemeDocumentPayloadJson } from "@/lib/photolog-theme";
import type { PublicProfile } from "@/lib/api/types";

export default async function UsernameLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}>) {
  const { username } = await params;
  const token = await getTokenFromCookies();

  let profile: PublicProfile | null = null;
  try {
    profile = await getProfile(username, token);
  } catch {
    profile = null;
  }

  const themePayloadJson = photologThemeDocumentPayloadJson(profile ?? undefined);

  return (
    <>
      <PhotologDocumentTheme themePayloadJson={themePayloadJson} />
      {children}
    </>
  );
}
