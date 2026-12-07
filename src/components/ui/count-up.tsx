"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const DURATION = 900;
// Exponential ease-out: fast start, gentle settle on the real figure.
const ease = (p: number) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p));

/** Counts from 0 (or the previous value) up to `value` when it first appears or changes. */
export function CountUp({
  value,
  decimals = 0,
  grouping = false,
}: {
  value: number;
  decimals?: number;
  grouping?: boolean;
}) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = from.current;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;
    if (reduce || start === value) {
      from.current = value;
      raf = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(raf);
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / DURATION);
      const current = start + (value - start) * ease(p);
      from.current = current;
      setShown(p >= 1 ? value : current);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const text = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: grouping,
  }).format(shown);
  // Screen readers get the final figure, not every intermediate frame.
  return (
    <>
      <span aria-hidden>{text}</span>
      <span className="sr-only">
        {new Intl.NumberFormat("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
          useGrouping: grouping,
        }).format(value)}
      </span>
    </>
  );
}

const NUMERIC = /^(\D*?)(-?\d[\d,]*(?:\.\d+)?)([\s\S]*)$/;

/**
 * Animates the leading number of a figure such as 12, "34.5 L" or "Rs 1,250"
 * and keeps any prefix or unit. Anything else is shown as it is.
 */
export function AnimatedValue({ children }: { children: ReactNode }) {
  if (typeof children === "number" && Number.isFinite(children)) {
    const decimals = Number.isInteger(children)
      ? 0
      : String(children).split(".")[1]!.length;
    return <CountUp value={children} decimals={decimals} />;
  }
  if (typeof children === "string") {
    const m = NUMERIC.exec(children.trim());
    if (m) {
      const raw = m[2]!;
      const n = Number(raw.replace(/,/g, ""));
      if (Number.isFinite(n)) {
        return (
          <>
            {m[1]}
            <CountUp
              value={n}
              decimals={raw.split(".")[1]?.length ?? 0}
              grouping={raw.includes(",")}
            />
            {m[3]}
          </>
        );
      }
    }
  }
  return <>{children}</>;
}
