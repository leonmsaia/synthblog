"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@/lib/api/types";
import { parseMePayload } from "@/lib/auth/parse-me-payload";
import { apiFetch, ACTIVITY_SEEN_EVENT, AUTH_CHANGED_EVENT } from "@/lib/apiFetch";
import { RetroOnboardingTips } from "@/components/retro/RetroOnboardingTips";
import { SiteNav } from "./SiteNav";

export function SiteNavWrapper() {
  const pathname = usePathname();
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;

  const loadInFlightRef = useRef<Promise<void> | null>(null);
  const mayCommitRef = useRef(true);

  const [user, setUser] = useState<User | null>(null);
  const [activityUnreadCount, setActivityUnreadCount] = useState(0);

  useEffect(() => {
    mayCommitRef.current = true;

    function loadUserSafe(): Promise<void> {
      if (loadInFlightRef.current) {
        return loadInFlightRef.current;
      }
      const run = (async () => {
        try {
          const res = await apiFetch("/api/auth/me");
          if (!mayCommitRef.current) {
            return;
          }
          if (res.status === 429) {
            return;
          }
          if (!res.ok) {
            setUser(null);
            return;
          }
          let json: unknown;
          try {
            json = await res.json();
          } catch {
            if (mayCommitRef.current) {
              setUser(null);
            }
            return;
          }
          if (!mayCommitRef.current) {
            return;
          }
          const next = parseMePayload(json);
          setUser(next);
        } catch {
          if (mayCommitRef.current) {
            setUser(null);
          }
        } finally {
          loadInFlightRef.current = null;
        }
      })();
      loadInFlightRef.current = run;
      return run;
    }

    function onAuthChanged() {
      void loadUserSafe().finally(() => {
        routerRef.current.refresh();
      });
    }

    void loadUserSafe();
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
    return () => {
      mayCommitRef.current = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setActivityUnreadCount(0);
      return;
    }
    void apiFetch("/api/activity/unread-count").then(async (res) => {
      if (!mayCommitRef.current) {
        return;
      }
      if (res.status === 401 || res.status === 403) {
        setActivityUnreadCount(0);
        return;
      }
      if (!res.ok) {
        return;
      }
      let json: unknown;
      try {
        json = await res.json();
      } catch {
        return;
      }
      if (!mayCommitRef.current) {
        return;
      }
      const count =
        typeof json === "object" &&
        json !== null &&
        "count" in json &&
        typeof (json as { count: unknown }).count === "number"
          ? (json as { count: number }).count
          : 0;
      setActivityUnreadCount(count);
    });
  }, [user]);

  useEffect(() => {
    if (!user) {
      return;
    }
    function onActivitySeen() {
      void apiFetch("/api/activity/unread-count").then(async (res) => {
        if (!mayCommitRef.current) {
          return;
        }
        if (res.status === 401 || res.status === 403) {
          setActivityUnreadCount(0);
          return;
        }
        if (!res.ok) {
          return;
        }
        let json: unknown;
        try {
          json = await res.json();
        } catch {
          return;
        }
        if (!mayCommitRef.current) {
          return;
        }
        const count =
          typeof json === "object" &&
          json !== null &&
          "count" in json &&
          typeof (json as { count: unknown }).count === "number"
            ? (json as { count: number }).count
            : 0;
        setActivityUnreadCount(count);
      });
    }
    window.addEventListener(ACTIVITY_SEEN_EVENT, onActivitySeen);
    return () => {
      window.removeEventListener(ACTIVITY_SEEN_EVENT, onActivitySeen);
    };
  }, [user]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      <SiteNav me={user} activityUnreadCount={activityUnreadCount} />
      <RetroOnboardingTips me={user} />
    </>
  );
}
