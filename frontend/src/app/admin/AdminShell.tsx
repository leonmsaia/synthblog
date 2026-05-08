"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import type { User } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [me, setMe] = useState<User | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await apiFetch("/api/auth/me");
      if (cancelled) return;
      if (!res.ok) {
        router.replace("/");
        return;
      }
      const data = (await res.json()) as { user?: User };
      const user = data.user;
      if (!user?.is_admin) {
        setDenied(true);
        router.replace("/");
        return;
      }
      setMe(user);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (denied) {
    return null;
  }

  if (!me) {
    return (
      <div
        className="min-h-[calc(100vh-2rem)] border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] p-3 text-[var(--retro-text)]"
        style={{ margin: "8px" }}
      >
        <p className="text-[11px] text-[var(--retro-muted)]">{t("admin.loading")}</p>
      </div>
    );
  }

  return (
    <div
      className="min-h-[calc(100vh-2rem)] border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] p-3 text-[var(--retro-text)]"
      style={{ margin: "8px" }}
    >
      <header className="mb-4 border-b border-[var(--retro-border-light)] pb-2">
        <div className="flex flex-wrap items-baseline gap-4">
          <strong className="text-base">{t("admin.panel")}</strong>
          <span className="text-[var(--retro-muted)]">
            {me.username} ({me.email})
          </span>
        </div>
        <nav className="mt-2 flex flex-wrap gap-4">
          {[
            { href: "/admin/users", label: t("admin.users") },
            { href: "/admin/posts", label: t("admin.posts") },
            { href: "/admin/reports", label: t("admin.reports") },
            { href: "/admin/media", label: t("admin.media") },
            { href: "/admin/system", label: t("admin.system") },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="retro-link font-bold">
              {item.label}
            </Link>
          ))}
          <Link href="/" className="retro-link">
            ← {t("nav.home")}
          </Link>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
