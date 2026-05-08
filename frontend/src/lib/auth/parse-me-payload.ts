import type { User } from "@/lib/api/types";

export function isUserShape(v: unknown): v is User {
  return (
    typeof v === "object" &&
    v !== null &&
    typeof (v as User).id === "number" &&
    typeof (v as User).username === "string"
  );
}

/** BFF `{ user }`, Laravel `{ data }`, o usuario plano en la raíz. */
export function parseMePayload(json: unknown): User | null {
  if (!json || typeof json !== "object") {
    return null;
  }
  const root = json as Record<string, unknown>;

  if (isUserShape(root.user)) {
    return root.user;
  }
  if (isUserShape(root)) {
    return root as User;
  }

  const data = root.data;
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (isUserShape(d.user)) {
      return d.user;
    }
    if (isUserShape(d)) {
      return d as User;
    }
  }

  return null;
}
