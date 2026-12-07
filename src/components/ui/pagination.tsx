"use client";

import { useI18n } from "@/lib/i18n/provider";
import { ChevronIcon } from "@/components/icons";

/** Page numbers with the current page in the middle; gaps shown as "…". */
function pageItems(page: number, count: number): Array<number | "gap"> {
  const pages = new Set(
    [1, count, page - 1, page, page + 1].filter((p) => p >= 1 && p <= count),
  );
  const sorted = [...pages].sort((a, b) => a - b);
  const out: Array<number | "gap"> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({
  page,
  pageCount,
  from,
  to,
  total,
  onChange,
}: {
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const { t } = useI18n();
  const nav =
    "inline-flex size-9 items-center justify-center rounded-xl text-sm font-semibold transition-colors";
  return (
    <nav
      aria-label={t("common.pagination")}
      className="mt-4 flex items-center justify-between gap-3"
    >
      <p className="text-xs text-ink/60 sm:text-sm">
        {t("common.showingRange", { from, to, total })}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label={t("common.previous")}
          className={`${nav} bg-paper text-ink shadow-[0_2px_8px_rgba(11,43,46,0.06)] hover:bg-neutral/5 disabled:opacity-40`}
        >
          <ChevronIcon className="size-4 rotate-180 rtl:rotate-0" />
        </button>
        {/* Phones: compact "2 / 5" */}
        <span className="px-2 text-xs font-semibold text-ink tabular-nums sm:hidden">
          {page} / {pageCount}
        </span>
        <div className="hidden items-center gap-1 sm:flex">
          {pageItems(page, pageCount).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-sm text-ink/40">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                aria-current={p === page ? "page" : undefined}
                className={`${nav} tabular-nums ${
                  p === page
                    ? "bg-primary text-white"
                    : "bg-paper text-ink shadow-[0_2px_8px_rgba(11,43,46,0.06)] hover:bg-neutral/5"
                }`}
              >
                {p}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount}
          aria-label={t("common.next")}
          className={`${nav} bg-paper text-ink shadow-[0_2px_8px_rgba(11,43,46,0.06)] hover:bg-neutral/5 disabled:opacity-40`}
        >
          <ChevronIcon className="size-4 rtl:rotate-180" />
        </button>
      </div>
    </nav>
  );
}
