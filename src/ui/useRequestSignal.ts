import { useEffect, useRef } from "react";

/**
 * One AbortSignal per request. A new request, leaving the page or a reload
 * cancels the one in flight, so nothing answers into a page that has gone and
 * a page restored from the back-forward cache starts clean.
 */
export function useRequestSignal(): () => AbortSignal {
  const current = useRef<AbortController | null>(null);
  useEffect(() => {
    const cancel = () => current.current?.abort();
    window.addEventListener("pagehide", cancel);
    return () => {
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, []);
  return () => {
    current.current?.abort();
    current.current = new AbortController();
    return current.current.signal;
  };
}
