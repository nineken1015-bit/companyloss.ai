import { useSyncExternalStore } from "react";

/** Hash router: сервер дээр тусгай тохиргоо шаардахгүй. Жишээ: #report-abc123 */
const read = () => window.location.hash.replace(/^#/, "");
const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, read);
  const [page, ...rest] = hash.split("-");
  return { page: page || "home", param: rest.join("-") || null };
}

export function navigate(to: string) {
  window.location.hash = to;
  window.scrollTo({ top: 0, behavior: "instant" });
}
