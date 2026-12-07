"use client";

import { useEffect, useRef, useState } from "react";
import type { MilkDayPoint } from "@/types/api";
import { formatShortDate } from "@/lib/format";

// Clinical teal palette: deep teal for morning, mint for evening.
const MORNING = "#0e4f54";
const EVENING = "#2bb3a3";
const GRID = "#dde8e8";
const AXIS = "#5b7275";

/**
 * Stacked daily bars (morning + evening litres). Hover / tap a bar to read
 * the day's figures. Pure SVG, scales to the container width.
 */
export function MilkChart({
  data,
  height = 180,
  lang = "en",
  emptyLabel = "No milk recorded in this period.",
}: {
  data: MilkDayPoint[];
  height?: number;
  lang?: "en" | "ur";
  emptyLabel?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const hasData = data.some((d) => d.morning + d.evening > 0);
  // Draw in real pixels so axis text stays readable at any card width.
  const box = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry)
        setMeasured(Math.max(240, Math.round(entry.contentRect.width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasData]);
  const max = Math.max(0, ...data.map((d) => d.morning + d.evening));
  if (data.length === 0 || max === 0) {
    return (
      <p className="py-10 text-center text-sm text-ink/60">{emptyLabel}</p>
    );
  }

  const width = measured;
  const padTop = 16;
  const padBottom = 26;
  const plotH = height - padTop - padBottom;
  const step = width / data.length;
  const barW = Math.max(4, Math.min(34, step * 0.62));
  const niceMax = niceCeil(max);
  const y = (v: number) => padTop + plotH - (v / niceMax) * plotH;
  const labelEvery = Math.ceil(
    data.length / Math.max(3, Math.floor(width / 70)),
  );
  const shown = active !== null ? data[active] : data[data.length - 1];

  return (
    <div ref={box}>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink/70">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-full"
            style={{ background: MORNING }}
          />{" "}
          Morning
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-full"
            style={{ background: EVENING }}
          />{" "}
          Evening
        </span>
        {shown ? (
          <span className="ms-auto font-semibold text-ink tabular-nums">
            {formatShortDate(shown.date, lang)} · {round(shown.morning)} +{" "}
            {round(shown.evening)} = {round(shown.morning + shown.evening)} L
          </span>
        ) : null}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Daily milk, morning and evening litres"
        onMouseLeave={() => setActive(null)}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line
              x1="0"
              x2={width}
              y1={y(niceMax * f)}
              y2={y(niceMax * f)}
              stroke={GRID}
              strokeWidth="1"
              strokeDasharray={f === 0 ? undefined : "3 4"}
            />
            <text x="2" y={y(niceMax * f) - 3} fontSize="10" fill={AXIS}>
              {round(niceMax * f)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = i * step + (step - barW) / 2;
          const mTop = y(d.morning);
          const eTop = y(d.morning + d.evening);
          return (
            <g
              key={d.date}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              opacity={active === null || active === i ? 1 : 0.45}
            >
              <rect
                x={i * step}
                y={padTop}
                width={step}
                height={plotH}
                fill="transparent"
              />
              {/* Both segments rise from the baseline together on first render. */}
              <g
                className="chart-bar"
                style={{
                  animationDelay: `${Math.min(i * 28, 420)}ms`,
                  transformOrigin: `50% ${y(0)}px`,
                  transformBox: "view-box",
                }}
              >
                <rect
                  x={x}
                  y={mTop}
                  width={barW}
                  height={Math.max(0, y(0) - mTop)}
                  fill={MORNING}
                  rx="3"
                />
                <rect
                  x={x}
                  y={eTop}
                  width={barW}
                  height={Math.max(0, mTop - eTop - 1)}
                  fill={EVENING}
                  rx="3"
                />
              </g>
              <title>{`${d.date}: ${round(d.morning)} + ${round(d.evening)} L`}</title>
              {i % labelEvery === 0 || i === data.length - 1 ? (
                <text
                  x={i * step + step / 2}
                  y={height - 8}
                  fontSize="10"
                  textAnchor="middle"
                  fill={AXIS}
                >
                  {formatShortDate(d.date, lang)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function niceCeil(n: number) {
  if (n <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(n));
  const m = n / pow;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * pow;
}

function round(n: number) {
  return Math.round(n * 10) / 10;
}
