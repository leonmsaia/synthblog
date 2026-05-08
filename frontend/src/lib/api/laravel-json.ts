import type { Paginated, WrappedData } from "./types";

export function isWrappedData<T>(v: unknown): v is WrappedData<T> {
  return (
    typeof v === "object" &&
    v !== null &&
    "data" in v &&
    typeof (v as WrappedData<T>).data !== "undefined"
  );
}

export function unwrapData<T>(json: unknown): T {
  if (isWrappedData<T>(json)) {
    return json.data;
  }
  return json as T;
}

export function isPaginated<T>(v: unknown): v is Paginated<T> {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return Array.isArray(o.data) && typeof o.meta === "object" && o.meta !== null;
}

export function parsePaginated<T>(json: unknown): Paginated<T> {
  if (!isPaginated<T>(json)) {
    throw new Error("Expected Laravel paginated JSON");
  }
  return json;
}
