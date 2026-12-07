"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { dashboardApi } from "@/api";
import { useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, formatNumber } from "@/lib/format";
import { speciesLabel } from "@/lib/labels";
import type { MessageKey } from "@/lib/i18n/en";
import type { Reminder } from "@/types/api";
import { MilkChart } from "@/components/charts/milk-chart";
import { TaskItem } from "@/components/reminders/task-item";
import { AnimatedValue } from "@/components/ui/count-up";
import { ButtonLink } from "@/components/ui/button";
import {
  HelpButton,
  HelpPanel,
  useHelpToggle,
} from "@/components/ui/page-help";
import {
  Card,
  EmptyState,
  ErrorState,
  SkeletonRows,
} from "@/components/ui/feedback";
import {
  AnimalsIcon,
  ChevronIcon,
  MilkIcon,
  OverdueIcon,
  QuickAddIcon,
  TodayIcon,
  TomorrowIcon,
  TrendDownIcon,
  TrendUpIcon,
  WeekIcon,
} from "@/components/icons";

const groups: Array<{
  key: "overdue" | "today" | "tomorrow" | "week";
  label: MessageKey;
  icon: typeof OverdueIcon;
}> = [
  { key: "overdue", label: "dashboard.overdue", icon: OverdueIcon },
  { key: "today", label: "dashboard.today", icon: TodayIcon },
  { key: "tomorrow", label: "dashboard.tomorrow", icon: TomorrowIcon },
  { key: "week", label: "dashboard.week", icon: WeekIcon },
];

export function FarmDashboard() {
  const { t, lang } = useI18n();
  const { data, error, loading, refetch } = useQuery(["dashboard"], () =>
    dashboardApi.get(),
  );
  const help = useHelpToggle();

  const openTasks = data
    ? data.counts.overdue +
      data.counts.today +
      data.counts.tomorrow +
      data.counts.week
    : 0;
  const milkChange =
    data && data.milk.yesterday > 0
      ? Math.round(
          ((data.milk.today - data.milk.yesterday) / data.milk.yesterday) * 100,
        )
      : null;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div>
        <div className="flex items-center justify-between gap-3 sm:items-end">
          <div className="flex min-w-0 items-center gap-1 sm:items-end sm:gap-2">
            <h1 className="min-w-0 text-[1.65rem] leading-tight font-semibold tracking-[-0.02em] text-primary sm:text-[2.5rem] sm:leading-none sm:tracking-[-0.03em]">
              {t("dashboard.title")}
            </h1>
            <HelpButton open={help.open} onClick={help.toggle} />
          </div>
          <ButtonLink
            href="/quick-add"
            size="sm"
            className="shrink-0 sm:h-11 sm:px-4 sm:text-sm"
          >
            <QuickAddIcon className="size-4 sm:size-5" />
            {t("dashboard.logActivity")}
          </ButtonLink>
        </div>
        <p className="mt-1.5 max-w-[58ch] text-sm leading-6 text-ink/70 sm:mt-3 sm:text-base sm:leading-7 sm:text-ink/75">
          {data ? (
            <span className="font-medium text-ink/80">
              {formatDate(data.today, lang, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              <span className="hidden sm:inline"> · </span>
            </span>
          ) : null}
          <span className="hidden sm:inline">{t("dashboard.subtitle")}</span>
        </p>
      </div>

      {help.open ? <HelpPanel topic="dashboard" onClose={help.close} /> : null}

      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-4">
        <SummaryCard
          icon={<TodayIcon className="size-5" />}
          tone="bg-secondary text-white"
          value={loading && !data ? "–" : String(openTasks)}
          label={t("dashboard.openTasks")}
          footer={
            data ? (
              <>
                {data.counts.overdue > 0 ? (
                  <span className="font-semibold text-danger">
                    {data.counts.overdue} {t("dashboard.overdue").toLowerCase()}{" "}
                    ·{" "}
                  </span>
                ) : null}
                {data.counts.later > 0 ? (
                  <span className="font-semibold text-secondary">
                    {t("dashboard.laterTasks", { n: data.counts.later })} ·{" "}
                  </span>
                ) : null}
                {t("dashboard.completedWeek", { n: data.counts.completedWeek })}
              </>
            ) : null
          }
          href="/reminders"
        />
        <SummaryCard
          icon={<AnimalsIcon className="size-5" />}
          tone="bg-mint-soft text-secondary"
          value={loading && !data ? "–" : String(data?.animals.total ?? 0)}
          label={t("dashboard.animals")}
          footer={
            data?.animals.bySpecies.length
              ? data.animals.bySpecies
                  .slice(0, 3)
                  .map((s) => `${s.count} ${speciesLabel(t, s.species)}`)
                  .join(" · ")
              : null
          }
          href="/animals"
        />
        <SummaryCard
          icon={<MilkIcon className="size-5" />}
          tone="bg-mint-soft text-secondary"
          value={
            loading && !data ? "–" : `${formatNumber(data?.milk.today ?? 0)} L`
          }
          label={t("dashboard.milkToday")}
          footer={
            data ? (
              <span className="inline-flex flex-wrap items-center gap-1">
                {milkChange !== null ? (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${milkChange < 0 ? "text-danger" : "text-ok"}`}
                  >
                    {milkChange < 0 ? (
                      <TrendDownIcon className="size-4" />
                    ) : (
                      <TrendUpIcon className="size-4" />
                    )}
                    {milkChange > 0 ? "+" : ""}
                    {milkChange}% {t("dashboard.vsYesterday")}
                  </span>
                ) : null}
                {data.milk.dropAlerts > 0 ? (
                  <span className="font-semibold text-danger">
                    {milkChange !== null ? "· " : ""}
                    {t("dashboard.dropAlerts", { n: data.milk.dropAlerts })}
                  </span>
                ) : null}
              </span>
            ) : null
          }
          href="/milk"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="max-sm:p-3.5">
          {loading && !data ? (
            <SkeletonRows rows={5} />
          ) : data && openTasks === 0 ? (
            <EmptyState>{t("dashboard.allClear")}</EmptyState>
          ) : data ? (
            <div className="space-y-5 sm:space-y-6">
              {groups.map((g) => {
                const items: Reminder[] = data.tasks[g.key];
                if (
                  items.length === 0 &&
                  (g.key === "overdue" || g.key === "tomorrow")
                )
                  return null;
                const Icon = g.icon;
                return (
                  <section key={g.key} aria-labelledby={`group-${g.key}`}>
                    <h2
                      id={`group-${g.key}`}
                      className={`mb-2 flex items-center gap-2 text-sm font-semibold sm:mb-3 sm:text-base ${
                        g.key === "overdue" ? "text-danger" : "text-primary"
                      }`}
                    >
                      <Icon className="size-4 sm:size-5" />
                      {t(g.label)}
                      <span className="rounded-full bg-surface px-2 text-xs text-ink/70">
                        {items.length}
                      </span>
                    </h2>
                    {items.length === 0 ? (
                      <p className="text-xs text-ink/55 sm:text-sm">
                        {t("dashboard.noTasks")}
                      </p>
                    ) : (
                      <TaskPager items={items} today={data.today} />
                    )}
                  </section>
                );
              })}
            </div>
          ) : null}
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="max-sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-primary sm:text-base">
                {t("dashboard.milkWeek")}
              </h2>
              <Link
                href="/milk"
                className="shrink-0 text-xs font-semibold text-secondary sm:text-sm"
              >
                {t("common.view")}
              </Link>
            </div>
            {data ? (
              <MilkChart data={data.milk.trend} lang={lang} height={150} />
            ) : (
              <SkeletonRows rows={2} />
            )}
          </Card>

          <Card className="max-sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-primary sm:text-base">
                {t("dashboard.herd")}
              </h2>
              <Link
                href="/animals"
                className="shrink-0 text-xs font-semibold text-secondary sm:text-sm"
              >
                {t("common.view")}
              </Link>
            </div>
            {data?.animals.bySpecies.length ? (
              <ul className="space-y-2.5">
                {data.animals.bySpecies.map((s) => (
                  <li key={s.species}>
                    <div className="mb-1 flex justify-between text-xs sm:text-sm">
                      <Link
                        href={`/animals?species=${s.species}`}
                        className="font-medium text-ink hover:underline"
                      >
                        {speciesLabel(t, s.species)}
                      </Link>
                      <span className="text-ink/70 tabular-nums">
                        {s.count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface">
                      <div
                        className="bar-fill h-full rounded-full bg-secondary"
                        style={{
                          width: `${(s.count / Math.max(1, data.animals.total)) * 100}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : data ? (
              <EmptyState
                action={
                  <ButtonLink href="/animals/new" size="sm">
                    {t("animals.add")}
                  </ButtonLink>
                }
              >
                {t("animals.empty")}
              </EmptyState>
            ) : (
              <SkeletonRows rows={3} />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  icon,
  tone,
  value,
  label,
  footer,
  href,
}: {
  icon: React.ReactNode;
  tone: string;
  value: string;
  label: string;
  footer?: React.ReactNode;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="surface-card rounded-[1.25rem] p-3.5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-mint sm:p-5"
    >
      <div className="flex items-center gap-3 sm:items-start sm:gap-4">
        <span
          className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full sm:size-12 ${tone}`}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink/70 sm:hidden">{label}</p>
          <p className="text-xl leading-tight font-semibold text-primary tabular-nums sm:text-3xl sm:leading-none">
            <AnimatedValue>{value}</AnimatedValue>
          </p>
          <p className="mt-2 hidden text-sm text-ink/70 sm:block">{label}</p>
          {footer ? (
            <div className="mt-0.5 truncate text-[0.7rem] text-ink/65 sm:mt-2 sm:text-xs sm:whitespace-normal">
              {footer}
            </div>
          ) : null}
        </div>
        <ChevronIcon className="size-5 shrink-0 text-ink/40 sm:hidden rtl:rotate-180" />
      </div>
    </Link>
  );
}

const PER_VIEW = 3;

/** Three task cards per view; ‹ › buttons and swipe move between views. */
function TaskPager({ items, today }: { items: Reminder[]; today: string }) {
  const { t, lang } = useI18n();
  const [page, setPage] = useState(0);
  const touchX = useRef<number | null>(null);
  const pageCount = Math.ceil(items.length / PER_VIEW);
  // Stay in range when tasks disappear (e.g. after a refresh).
  const current = Math.min(page, pageCount - 1);
  const start = current * PER_VIEW;
  const shown = items.slice(start, start + PER_VIEW);
  const rtl = lang === "ur";

  const go = (delta: number) =>
    setPage(Math.max(0, Math.min(pageCount - 1, current + delta)));

  const arrow =
    "inline-flex size-8 items-center justify-center rounded-lg border border-neutral/15 bg-paper text-ink hover:bg-surface disabled:opacity-35 disabled:hover:bg-paper";

  return (
    <div>
      {pageCount > 1 ? (
        <div className="mb-2 flex items-center justify-end gap-2">
          <span className="text-[0.7rem] text-ink/55 tabular-nums sm:text-xs">
            {t("dashboard.pagerRange", {
              from: start + 1,
              to: start + shown.length,
              total: items.length,
            })}
          </span>
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={current === 0}
            aria-label={t("common.previous")}
            className={arrow}
          >
            <ChevronIcon className="size-4 rotate-180 rtl:rotate-0" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={current >= pageCount - 1}
            aria-label={t("common.next")}
            className={arrow}
          >
            <ChevronIcon className="size-4 rtl:rotate-180" />
          </button>
        </div>
      ) : null}
      <ul
        key={current}
        className="animate-[pager-in_180ms_ease-out] touch-pan-y space-y-2"
        onTouchStart={(e) => {
          touchX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchX.current;
          touchX.current = null;
          const endX = e.changedTouches[0]?.clientX;
          if (startX === null || endX === undefined) return;
          const dx = endX - startX;
          if (Math.abs(dx) < 40) return;
          // Swipe left = next (right-to-left layouts mirror it).
          go(dx < 0 !== rtl ? 1 : -1);
        }}
      >
        {shown.map((r) => (
          <TaskItem key={r.id} reminder={r} today={today} stacked />
        ))}
      </ul>
      {pageCount > 1 ? (
        <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
          {Array.from({ length: pageCount }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? "w-4 bg-secondary" : "w-1.5 bg-neutral/25"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
