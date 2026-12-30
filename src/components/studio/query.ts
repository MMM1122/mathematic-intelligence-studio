"use client";
import { useSyncExternalStore } from "react";
const listen = (f: () => void) => {
  window.addEventListener("popstate", f);
  window.addEventListener("mim-query", f);
  return () => {
    window.removeEventListener("popstate", f);
    window.removeEventListener("mim-query", f);
  };
};
export function useQuery() {
  return new URLSearchParams(
    useSyncExternalStore(
      listen,
      () => location.search,
      () => "",
    ),
  );
}
export function changeQuery(p: Record<string, string>) {
  const url = new URL(location.href);
  for (const [k, v] of Object.entries(p))
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  if (url.href !== location.href) {
    history.pushState(null, "", url);
    window.dispatchEvent(new Event("mim-query"));
  }
}
