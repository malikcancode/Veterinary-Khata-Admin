"use client";

import { useState } from "react";
import { errorMessage, milkApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, formatNumber } from "@/lib/format";
import type { MilkRecord } from "@/types/api";
import { MilkIcon, TrashIcon } from "@/components/icons";
import {
  ConfirmDialog,
  ErrorState,
  SkeletonRows,
} from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { Section } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";

const PAGE_SIZE = 10;

/** Day-by-day milk records for one animal, newest first, 10 per page. */
export function MilkHistory({
  animalId,
  className = "",
}: {
  animalId: string;
  className?: string;
}) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<MilkRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { data, error, loading, refetch } = useQuery(
    ["milk", "animal-history", animalId, page],
    () => milkApi.list({ animal: animalId, page, limit: PAGE_SIZE }),
  );

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const items = data?.items ?? [];

  async function onDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await milkApi.remove(toDelete.id);
      invalidate("milk", "animal", "dashboard");
      toast(t("common.deleted"));
      setToDelete(null);
      // Last row on a later page removed: step back a page.
      if (items.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Section
      className={className}
      icon={<MilkIcon className="size-4" />}
      title={t("milkHistory.title")}
      description={t("milkHistory.hint")}
      action={
        total ? (
          <span className="text-xs font-medium text-ink/55">
            {t("milkHistory.days", { n: total })}
          </span>
        ) : null
      }
      bodyClassName="pt-2"
    >
      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : null}
      {loading && !data ? (
        <SkeletonRows rows={4} />
      ) : !items.length ? (
        <p className="rounded-xl bg-surface px-3 py-6 text-center text-xs text-ink/60 sm:text-sm">
          {t("detail.noMilk")}
        </p>
      ) : (
        <>
          {/* Column headings */}
          <div className="grid grid-cols-[1fr_3.25rem_3.25rem_3.75rem_2rem] items-center gap-2 border-b border-neutral/10 px-1 pb-2 text-[0.7rem] font-medium text-ink/50 sm:grid-cols-[1fr_5rem_5rem_5.5rem_2.25rem] sm:text-xs">
            <span>{t("common.date")}</span>
            <span className="text-end">{t("milkHistory.am")}</span>
            <span className="text-end">{t("milkHistory.pm")}</span>
            <span className="text-end">{t("milkPage.total")}</span>
            <span />
          </div>
          <ul className="divide-y divide-neutral/10">
            {items.map((rec) => (
              <li key={rec.id} className="px-1 py-2.5">
                <div className="grid grid-cols-[1fr_3.25rem_3.25rem_3.75rem_2rem] items-center gap-2 sm:grid-cols-[1fr_5rem_5rem_5.5rem_2.25rem]">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink sm:text-sm">
                      {formatDate(rec.date, lang, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                    <p className="text-[0.7rem] text-ink/50">
                      {formatDate(rec.date, lang, { weekday: "long" })}
                    </p>
                  </div>
                  <span className="text-end text-xs text-ink/75 tabular-nums sm:text-sm">
                    {litres(rec.morning)}
                  </span>
                  <span className="text-end text-xs text-ink/75 tabular-nums sm:text-sm">
                    {litres(rec.evening)}
                  </span>
                  <span className="text-end text-sm font-semibold text-ink tabular-nums">
                    {formatNumber(rec.total)} L
                  </span>
                  <button
                    type="button"
                    onClick={() => setToDelete(rec)}
                    aria-label={`${t("common.delete")} · ${formatDate(rec.date, lang)}`}
                    className="inline-flex size-8 items-center justify-center justify-self-end rounded-lg text-ink/35 hover:bg-danger-soft hover:text-danger"
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </div>
                {rec.dropAlert?.percent || rec.notes ? (
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem]">
                    {rec.dropAlert?.percent ? (
                      <span className="rounded-full bg-danger-soft px-2 py-0.5 font-semibold text-danger">
                        {t("milkHistory.drop", {
                          pct: rec.dropAlert.percent,
                          avg: formatNumber(rec.dropAlert.baseline),
                        })}
                      </span>
                    ) : null}
                    {rec.notes ? (
                      <span className="text-ink/60">{rec.notes}</span>
                    ) : null}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          {pageCount > 1 ? (
            <Pagination
              page={page}
              pageCount={pageCount}
              from={(page - 1) * PAGE_SIZE + 1}
              to={(page - 1) * PAGE_SIZE + items.length}
              total={total}
              onChange={setPage}
            />
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t("common.delete")}
        message={
          toDelete
            ? t("milkHistory.deleteConfirm", {
                date: formatDate(toDelete.date, lang),
                total: formatNumber(toDelete.total),
              })
            : ""
        }
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        busy={deleting}
        onConfirm={() => void onDelete()}
        onClose={() => setToDelete(null)}
      />
    </Section>
  );
}

function litres(n: number) {
  return n ? `${formatNumber(n)}` : "–";
}
