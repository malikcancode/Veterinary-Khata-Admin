"use client";

import { useEffect, useRef, useState } from "react";
import type { FinancePoint } from "@/types/api";
import { formatDate, formatMoney, formatMoneyShort } from "@/lib/format";

// Teal for money coming in, orange for money going out.
const INCOME = "#13877c";
const EXPENSE = "#b25e09";
const GRID = "#dde8e8";
const AXIS = "#5b7275";

/**
 * Income vs expenses as side-by-side vertical bars for each day or month,
 * like a cricket "Manhattan" chart comparing two teams' runs per over: a
 * taller teal bar than orange bar means that day made a profit. Hover / tap
 * a column to read its figures.
 */
export function FinanceChart({
  data,
  group,
  height = 220,
  lang = "en",
  labels,
}: {
  data: FinancePoint[];
  group: "day" | "month";
  height?: number;
  lang?: "en" | "ur";
  labels: { income: string; expenses: string; profit: string; empty: string };
}) {
  const [active, setActive] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(640);
  const max = Math.max(0, ...data.map((d) => Math.max(d.income, d.expenses)));
  const hasData = data.length > 0 && max > 0;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setMeasured(Math.max(260, Math.round(entry.contentRect.width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasData]);

  if (!hasData) {
    return <p className="py-12 text-center text-sm text-ink/60">{labels.empty}</p>;
  }

  const width = measured;
  const padTop = 14;
  const padBottom = 26;
  const padLeft = 36; // room for the rupee axis
  const padRight = 4;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const niceMax = niceCeil(max);
  const n = data.length;
  const step = plotW / n;
  // Two bars per column with a small gap between them and between columns.
  const barW = Math.max(2, Math.min(18, step * 0.36));
  const pairGap = Math.min(2, barW * 0.25);
  const colX = (i: number) => padLeft + i * step;
  const y = (v: number) => padTop + plotH - (v / niceMax) * plotH;
  const labelEvery = Math.ceil(n / Math.max(3, Math.floor(plotW / 64)));
  const label = (iso: string) =>
    group === "month"
      ? formatDate(iso, lang, { month: "short", year: "2-digit" })
      : formatDate(iso, lang, { day: "numeric", month: "short" });

  const shown = data[active ?? n - 1]!;

  return (
    <div ref={box}>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink/70">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: INCOME }} />
          {labels.income}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: EXPENSE }} />
          {labels.expenses}
        </span>
      </div>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-xl bg-surface px-3 py-2 text-xs tabular-nums">
        <span className="font-semibold text-ink">{label(shown.date)}</span>
        <span style={{ color: INCOME }}>
          {labels.income} {formatMoney(shown.income)}
        </span>
        <span style={{ color: EXPENSE }}>
          {labels.expenses} {formatMoney(shown.expenses)}
        </span>
        <span className={`font-semibold ${shown.profit < 0 ? "text-danger" : "text-ok"}`}>
          {labels.profit} {formatMoney(shown.profit)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${labels.income} / ${labels.expenses}`}
        onMouseLeave={() => setActive(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={y(niceMax * f)}
              y2={y(niceMax * f)}
              stroke={GRID}
              strokeWidth="1"
              strokeDasharray={f === 0 ? undefined : "3 4"}
            />
            <text x={padLeft - 6} y={y(niceMax * f) + 3} fontSize="10" textAnchor="end" fill={AXIS}>
              {formatMoneyShort(niceMax * f)}
            </text>
          </g>
        ))}

        {data.map((d, i) => {
          const center = colX(i) + step / 2;
          const incomeX = center - pairGap / 2 - barW;
          const expenseX = center + pairGap / 2;
          const dim = active !== null && active !== i;
          return (
            <g
              key={d.date}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              opacity={dim ? 0.4 : 1}
            >
              {/* Whole column is the hit area, so thin bars are easy to tap. */}
              <rect x={colX(i)} y={padTop} width={step} height={plotH} fill="transparent" />
              <g
                className="chart-bar"
                style={{
                  animationDelay: `${Math.min(i * 22, 420)}ms`,
                  transformOrigin: `50% ${y(0)}px`,
                  transformBox: "view-box",
                }}
              >
                <rect
                  x={incomeX}
                  y={y(d.income)}
                  width={barW}
                  height={Math.max(0, y(0) - y(d.income))}
                  fill={INCOME}
                  rx={Math.min(3, barW / 3)}
                />
                <rect
                  x={expenseX}
                  y={y(d.expenses)}
                  width={barW}
                  height={Math.max(0, y(0) - y(d.expenses))}
                  fill={EXPENSE}
                  rx={Math.min(3, barW / 3)}
                />
              </g>
              <title>{`${label(d.date)}: ${labels.income} ${formatMoney(d.income)}, ${labels.expenses} ${formatMoney(d.expenses)}`}</title>
              {i % labelEvery === 0 || i === n - 1 ? (
                <text x={center} y={height - 8} fontSize="10" textAnchor="middle" fill={AXIS}>
                  {label(d.date)}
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
