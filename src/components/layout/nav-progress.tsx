"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Phase = "idle" | "loading" | "done";

/** Same-app link that leads to another page (not a new tab or download). */
function navigatingLink(event: MouseEvent): boolean {
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return false;
  const a = (event.target as Element | null)?.closest?.("a");
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return false;
  const href = a.getAttribute("href");
  if (!href || href.startsWith("#")) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  return url.pathname !== location.pathname;
}

/**
 * Thin teal bar at the top of the screen while a page change is in flight,
 * so a tap always gets immediate feedback on slow farm connections.
 */
export function NavProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [lastPath, setLastPath] = useState(pathname);

  if (lastPath !== pathname) {
    setLastPath(pathname);
    if (phase === "loading") setPhase("done");
  }

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (navigatingLink(event)) setPhase("loading");
    };
    // Capture phase: Next's <Link> cancels the click before it bubbles.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (phase === "idle") return;
    // Finish the bar, or give up if the page never changed.
    const timer = setTimeout(
      () => setPhase("idle"),
      phase === "done" ? 450 : 10_000,
    );
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] print:hidden"
    >
      <div
        className={`nav-progress h-full origin-left bg-gradient-to-r from-secondary to-accent shadow-[0_0_10px_rgba(43,179,163,0.7)] rtl:origin-right ${
          phase === "loading" ? "is-loading" : phase === "done" ? "is-done" : ""
        }`}
      />
    </div>
  );
}
