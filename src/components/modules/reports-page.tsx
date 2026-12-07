"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  errorMessage,
  reportsApi,
  type AnimalsReport,
  type BreedingReport,
  type MedicalReport,
  type PeriodReport,
  type ReportAnimal,
  type ReportKind,
  type ReportQuery,
} from "@/api";
import { MilkChart } from "@/components/charts/milk-chart";
import {
  BreedingIcon,
  ChevronIcon,
  ExportIcon,
  HealthIcon,
  MilkIcon,
  PrintIcon,
  RemindersIcon,
  AnimalsIcon,
} from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Badge, ErrorState, LoadingBlock } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { FilterChips, Section, StatStrip } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { formatDate, formatNumber, todayKey } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import {
  breedingLabel,
  healthLabel,
  reminderTypeLabel,
  speciesLabel,
} from "@/lib/labels";

const TABS = ["daily", "monthly", "animals", "breeding", "medical"] as const;
type Tab = (typeof TABS)[number];
const SPECIES = ["cow", "buffalo", "goat", "sheep", "dog", "cat", "other"];
const PAGE = 12;

/* ------------------------------------------------------------ date helpers */

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const parse = (key: string) => new Date(`${key}T00:00:00Z`);
const shiftDay = (key: string, n: number) =>
  keyOf(new Date(parse(key).getTime() + n * 86_400_000));
function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return { from: `${month}-01`, to: keyOf(new Date(Date.UTC(y, m, 0))) };
}

const rs = (n: number | null | undefined) =>
  `Rs ${Math.round(n ?? 0).toLocaleString("en-US")}`;
const litres = (n: number) => `${formatNumber(n)} L`;

function usePaged<T>(items: T[], size = PAGE) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * size;
  return {
    rows: items.slice(start, start + size),
    pager:
      items.length > size ? (
        <div className="mt-3 print:hidden">
          <Pagination
            page={current}
            pageCount={pageCount}
            from={start + 1}
            to={Math.min(start + size, items.length)}
            total={items.length}
            onChange={setPage}
          />
        </div>
      ) : null,
  };
}

/* ------------------------------------------------------------------- page */

export function ReportsPage() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get("tab");
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? "")
    ? (raw as Tab)
    : "monthly";

  const today = todayKey();
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [range, setRange] = useState({
    from: `${today.slice(0, 7)}-01`,
    to: today,
  });
  const [species, setSpecies] = useState("");
  const [downloading, setDownloading] = useState(false);

  const query: ReportQuery =
    tab === "daily"
      ? { from: day, to: day }
      : tab === "monthly"
        ? monthRange(month)
        : {
            ...range,
            ...(tab === "animals" && species ? { species } : {}),
          };
  const kind: ReportKind =
    tab === "daily" || tab === "monthly" ? "period" : tab;

  function setTab(next: Tab) {
    const p = new URLSearchParams(params.toString());
    p.set("tab", next);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  }

  async function downloadCsv() {
    setDownloading(true);
    try {
      await reportsApi.csv(kind, query);
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setDownloading(false);
    }
  }

  const periodText =
    query.from === query.to
      ? formatDate(query.from, lang, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : `${formatDate(query.from, lang)} – ${formatDate(query.to, lang)}`;

  return (
    <PageShell
      quiet
      title={t("rep.title")}
      description={t("rep.subtitle")}
      action={
        <div className="flex gap-2 print:hidden">
          <Button
            size="sm"
            variant="outline"
            loading={downloading}
            onClick={() => void downloadCsv()}
          >
            <ExportIcon className="size-4" />
            {t("rep.csv")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <PrintIcon className="size-4" />
            <span className="max-sm:sr-only">{t("rep.print")}</span>
          </Button>
        </div>
      }
    >
      <div className="mb-3 print:hidden">
        <FilterChips
          label={t("rep.title")}
          value={tab}
          onChange={setTab}
          options={TABS.map((v) => ({ value: v, label: t(`rep.tab.${v}`) }))}
        />
      </div>

      <div
        className={`surface-card mb-4 flex flex-wrap items-end gap-3 rounded-[1.25rem] p-3 sm:p-4 print:hidden ${
          tab === "daily" || tab === "monthly"
            ? "justify-center sm:justify-start"
            : ""
        }`}
      >
        {tab === "daily" ? (
          <Stepper
            label={t("rep.date")}
            onPrev={() => setDay((d) => shiftDay(d, -1))}
            onNext={() => setDay((d) => shiftDay(d, 1))}
            nextDisabled={day >= today}
          >
            <Input
              type="date"
              value={day}
              max={today}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className="h-10"
              aria-label={t("rep.date")}
            />
          </Stepper>
        ) : tab === "monthly" ? (
          <Stepper
            label={t("rep.month")}
            onPrev={() => setMonth((m) => shiftMonth(m, -1))}
            onNext={() => setMonth((m) => shiftMonth(m, 1))}
            nextDisabled={month >= today.slice(0, 7)}
          >
            <Input
              type="month"
              value={month}
              max={today.slice(0, 7)}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              className="h-10"
              aria-label={t("rep.month")}
            />
          </Stepper>
        ) : (
          <>
            <label className="grid gap-1 text-xs text-ink/70">
              {t("rep.from")}
              <Input
                type="date"
                value={range.from}
                max={range.to}
                onChange={(e) =>
                  e.target.value &&
                  setRange((r) => ({ ...r, from: e.target.value }))
                }
                className="h-10"
              />
            </label>
            <label className="grid gap-1 text-xs text-ink/70">
              {t("rep.to")}
              <Input
                type="date"
                value={range.to}
                min={range.from}
                onChange={(e) =>
                  e.target.value &&
                  setRange((r) => ({ ...r, to: e.target.value }))
                }
                className="h-10"
              />
            </label>
            {tab === "animals" ? (
              <label className="grid gap-1 text-xs text-ink/70">
                {t("field.species")}
                <Select
                  value={species}
                  onChange={(e) => setSpecies(e.target.value)}
                  className="h-10"
                >
                  <option value="">{t("rep.allSpecies")}</option>
                  {SPECIES.map((s) => (
                    <option key={s} value={s}>
                      {speciesLabel(t, s)}
                    </option>
                  ))}
                </Select>
              </label>
            ) : null}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["rep.preset.thisMonth", `${today.slice(0, 7)}-01`],
                  [
                    "rep.preset.last3",
                    `${shiftMonth(today.slice(0, 7), -2)}-01`,
                  ],
                  ["rep.preset.year", `${today.slice(0, 4)}-01-01`],
                ] as const
              ).map(([labelKey, from]) => {
                const on = range.from === from && range.to === today;
                return (
                  <button
                    key={labelKey}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setRange({ from, to: today })}
                    className={`h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                      on
                        ? "bg-primary text-white"
                        : "bg-mint-soft text-primary hover:bg-mint/50"
                    }`}
                  >
                    {t(labelKey)}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Printed copies say which report and period they cover. */}
      <p className="mb-4 hidden text-sm font-semibold text-primary print:block">
        {t(`rep.tab.${tab}`)} · {periodText}
      </p>

      {kind === "period" ? (
        <PeriodView query={query} daily={tab === "daily"} />
      ) : kind === "animals" ? (
        <AnimalsView query={query} />
      ) : kind === "breeding" ? (
        <BreedingView query={query} />
      ) : (
        <MedicalView query={query} />
      )}
    </PageShell>
  );
}

function Stepper({
  label,
  children,
  onPrev,
  onNext,
  nextDisabled,
}: {
  label: string;
  children: ReactNode;
  onPrev: () => void;
  onNext: () => void;
  nextDisabled: boolean;
}) {
  const { t } = useI18n();
  const arrow =
    "inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-primary hover:border-mint hover:bg-mint-soft disabled:opacity-40";
  return (
    <div className="grid justify-items-center gap-1 text-xs text-ink/70 sm:justify-items-start">
      {label}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          className={arrow}
          aria-label={t("rep.prev")}
        >
          <ChevronIcon className="size-4 rotate-180 rtl:rotate-0" />
        </button>
        {children}
        <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          className={arrow}
          aria-label={t("rep.next")}
        >
          <ChevronIcon className="size-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- shared pieces */

function useReport<T>(kind: ReportKind, query: ReportQuery) {
  return useQuery<T>(["reports", kind, query], (signal) =>
    (reportsApi[kind] as (q: ReportQuery, s: AbortSignal) => Promise<T>)(
      query,
      signal,
    ),
  );
}

function Loading({
  error,
  refetch,
}: {
  error: Error | null;
  refetch: () => void;
}) {
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  return (
    <LoadingBlock className="surface-card min-h-[50dvh] rounded-[1.25rem]" />
  );
}

function AnimalCell({ animal }: { animal: ReportAnimal | null }) {
  if (!animal) return <span className="text-ink/45">—</span>;
  return (
    <Link
      href={`/animals/${animal.id}`}
      className="group inline-flex min-w-0 items-baseline gap-1.5"
    >
      <span className="font-semibold text-primary group-hover:underline">
        {animal.tag}
      </span>
      {animal.name ? (
        <span className="truncate text-ink/60">{animal.name}</span>
      ) : null}
    </Link>
  );
}

function Empty({ children }: { children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <p className="py-2 text-sm text-ink/55">{children ?? t("rep.nothing")}</p>
  );
}

/** A plain list: animal or label on the start side, figures on the end side. */
function Rows({
  items,
}: {
  items: Array<{
    key: string;
    start: ReactNode;
    sub?: ReactNode;
    end?: ReactNode;
  }>;
}) {
  return (
    <ul className="divide-y divide-line">
      {items.map((x) => (
        <li
          key={x.key}
          className="flex items-center justify-between gap-3 py-2.5 text-sm"
        >
          <div className="min-w-0">
            <div className="truncate">{x.start}</div>
            {x.sub ? (
              <div className="mt-0.5 text-xs text-ink/55">{x.sub}</div>
            ) : null}
          </div>
          {x.end !== undefined ? (
            <div className="shrink-0 text-end tabular-nums">{x.end}</div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Horizontal bars, e.g. treatments by type. */
function Bars({
  items,
}: {
  items: Array<{
    key: string;
    label: ReactNode;
    value: number;
    text: ReactNode;
  }>;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.key}>
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span className="text-ink">{i.label}</span>
            <span className="tabular-nums text-ink/70">{i.text}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface">
            <div
              className="bar-fill h-full rounded-full bg-secondary"
              style={{ width: `${(i.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Table({
  head,
  children,
  minWidth = "34rem",
}: {
  head: ReactNode[];
  children: ReactNode;
  minWidth?: string;
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5 print:overflow-visible">
      <table className="w-full text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line text-start text-xs text-ink/55">
            {head.map((h, i) => (
              <th
                key={i}
                className={`py-2 font-medium ${i === 0 ? "text-start" : "text-end"} ${i > 0 ? "ps-3" : ""}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line [&_td]:py-2.5 [&_td:not(:first-child)]:ps-3 [&_td:not(:first-child)]:text-end [&_td]:tabular-nums">
          {children}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------ daily and monthly */

function PeriodView({ query, daily }: { query: ReportQuery; daily: boolean }) {
  const { t, lang } = useI18n();
  const { data, error, refetch } = useReport<PeriodReport>("period", query);

  const activities = data
    ? [
        ...data.health.records.map((h) => ({
          key: `h${h.id}`,
          date: h.date,
          animal: h.animal,
          what: [healthLabel(t, h.type), h.title || h.medicine]
            .filter(Boolean)
            .join(" · "),
          cost: h.cost,
        })),
        ...data.breeding.records.map((b) => ({
          key: `b${b.id}`,
          date: b.date,
          animal: b.animal,
          what: breedingLabel(t, b.type),
          cost: null as number | null,
        })),
      ].sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const acts = usePaged(activities);
  const due = usePaged(data?.reminders ?? [], 10);
  const milkRows = usePaged(data?.milk.perAnimal ?? []);

  if (!data) return <Loading error={error} refetch={() => void refetch()} />;
  const { milk, health, breeding, herd } = data;
  const change = milk.prevTotal
    ? Math.round(((milk.total - milk.prevTotal) / milk.prevTotal) * 100)
    : null;

  return (
    <div className="min-w-0 space-y-4">
      <StatStrip
        items={[
          {
            label: t("rep.milk"),
            value: litres(milk.total),
            hint:
              change === null ? (
                t("rep.noPrev")
              ) : (
                <span className={change < 0 ? "text-danger" : "text-ok"}>
                  {t("rep.vsPrev", { p: change > 0 ? `+${change}` : change })}
                </span>
              ),
          },
          daily
            ? {
                label: `${t("rep.morning")} / ${t("rep.evening")}`,
                value: `${formatNumber(milk.morning)} / ${formatNumber(milk.evening)}`,
              }
            : { label: t("rep.milkAvg"), value: litres(milk.avgPerDay) },
          {
            label: t("rep.healthCount"),
            value: health.count,
            hint: rs(health.cost),
          },
          {
            label: t("rep.births"),
            value: breeding.counts.births,
            hint: breeding.counts.offspring
              ? t("rep.offspring", { n: breeding.counts.offspring })
              : undefined,
          },
        ]}
      />

      {!daily ? (
        <Section
          icon={<MilkIcon className="size-4" />}
          title={t("rep.milkByDay")}
        >
          <MilkChart
            data={milk.series}
            lang={lang}
            height={200}
            emptyLabel={t("rep.nothing")}
          />
        </Section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Section
          icon={<MilkIcon className="size-4" />}
          title={t("rep.milkByAnimal")}
        >
          {milk.perAnimal.length ? (
            <>
              <Table
                minWidth="19rem"
                head={[
                  t("rep.animal"),
                  t("rep.morning"),
                  t("rep.evening"),
                  t("rep.total"),
                  daily ? t("rep.drops") : t("rep.avg"),
                ]}
              >
                {milkRows.rows.map((m) => (
                  <tr key={m.animal?.id}>
                    <td>
                      <AnimalCell animal={m.animal} />
                    </td>
                    <td>{formatNumber(m.morning)}</td>
                    <td>{formatNumber(m.evening)}</td>
                    <td className="font-semibold text-primary">
                      {formatNumber(m.total)}
                    </td>
                    <td className={daily && m.drops ? "text-danger" : ""}>
                      {daily ? m.drops || "—" : formatNumber(m.avg)}
                    </td>
                  </tr>
                ))}
              </Table>
              {milkRows.pager}
            </>
          ) : (
            <Empty />
          )}
        </Section>

        <Section
          icon={<HealthIcon className="size-4" />}
          title={t("rep.healthWork")}
        >
          <Bars
            items={Object.entries(health.byType).map(([type, v]) => ({
              key: type,
              label: healthLabel(t, type),
              value: v.count,
              text: (
                <>
                  {v.count}
                  {v.cost ? (
                    <span className="ms-2 text-xs text-ink/50">
                      {rs(v.cost)}
                    </span>
                  ) : null}
                </>
              ),
            }))}
          />
        </Section>

        <Section
          icon={<BreedingIcon className="size-4" />}
          title={t("rep.breedingWork")}
        >
          <Rows
            items={[
              ["heat", t("rep.heats"), breeding.counts.heat],
              ["ins", t("rep.inseminations"), breeding.counts.insemination],
              ["preg", t("rep.pregnantConfirmed"), breeding.counts.pregnant],
              ["notp", t("rep.notPregnant"), breeding.counts.notPregnant],
              ["birth", t("rep.births"), breeding.counts.births],
            ].map(([key, label, n]) => ({
              key: String(key),
              start: label,
              end: <span className="font-semibold text-primary">{n}</span>,
            }))}
          />
        </Section>

        <Section
          icon={<AnimalsIcon className="size-4" />}
          title={t("rep.herd")}
        >
          <Rows
            items={[
              ["active", t("rep.active"), herd.active, false],
              ["added", t("rep.added"), herd.added, false],
              ["sold", t("rep.sold"), herd.sold, false],
              ["died", t("rep.died"), herd.deceased, herd.deceased > 0],
            ].map(([key, label, n, bad]) => ({
              key: String(key),
              start: label,
              end: (
                <span
                  className={`font-semibold ${bad ? "text-danger" : "text-primary"}`}
                >
                  {n}
                </span>
              ),
            }))}
          />
        </Section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Section title={t("rep.activities")}>
          {activities.length ? (
            <>
              <Rows
                items={acts.rows.map((a) => ({
                  key: a.key,
                  start: <AnimalCell animal={a.animal} />,
                  sub: daily
                    ? a.what
                    : `${formatDate(a.date, lang)} · ${a.what}`,
                  end: a.cost ? (
                    <span className="text-xs text-ink/60">{rs(a.cost)}</span>
                  ) : null,
                }))}
              />
              {acts.pager}
            </>
          ) : (
            <Empty />
          )}
        </Section>

        <Section
          icon={<RemindersIcon className="size-4" />}
          title={t("rep.remindersDue")}
        >
          {data.reminders.length ? (
            <>
              <Rows
                items={due.rows.map((m) => ({
                  key: m.id,
                  start: <AnimalCell animal={m.animal} />,
                  sub: m.title || reminderTypeLabel(t, m.type),
                  end: (
                    <span className="text-xs text-ink/60">
                      {formatDate(m.dueDate, lang)}
                    </span>
                  ),
                }))}
              />
              {due.pager}
            </>
          ) : (
            <Empty />
          )}
        </Section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ animal-wise */

function BreedingBadge({
  status,
  due,
}: {
  status: string | null;
  due: string | null;
}) {
  const { t, lang } = useI18n();
  if (!status) return <span className="text-ink/40">—</span>;
  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <Badge
        tone={
          status === "pregnant"
            ? "success"
            : status === "inseminated"
              ? "accent"
              : "muted"
        }
      >
        {t(`rep.state.${status}` as "rep.state.open")}
      </Badge>
      {due ? (
        <span className="text-[0.7rem] text-ink/55">
          {t("rep.due", { date: formatDate(due, lang) })}
        </span>
      ) : null}
    </span>
  );
}

function AnimalsView({ query }: { query: ReportQuery }) {
  const { t, lang } = useI18n();
  const { data, error, refetch } = useReport<AnimalsReport>("animals", query);
  const paged = usePaged(data?.rows ?? [], 15);
  if (!data) return <Loading error={error} refetch={() => void refetch()} />;

  return (
    <div className="min-w-0 space-y-4">
      <StatStrip
        items={[
          { label: t("rep.animalsCount"), value: data.totals.animals },
          { label: t("rep.milk"), value: litres(data.totals.milk) },
          { label: t("rep.healthCost"), value: rs(data.totals.healthCost) },
          { label: t("rep.pregnantNow"), value: data.totals.pregnant },
        ]}
      />
      <Section
        icon={<AnimalsIcon className="size-4" />}
        title={t("rep.tab.animals")}
      >
        {data.rows.length ? (
          <>
            <Table
              minWidth="40rem"
              head={[
                t("rep.animal"),
                t("rep.milk"),
                t("rep.avg"),
                t("rep.healthCount"),
                t("rep.cost"),
                t("rep.breedingStatus"),
                t("rep.lastHealth"),
              ]}
            >
              {paged.rows.map((r) => (
                <tr key={r.animal.id}>
                  <td>
                    <AnimalCell animal={r.animal} />
                    <div className="text-xs text-ink/50">
                      {speciesLabel(t, r.animal.species)}
                    </div>
                  </td>
                  <td className="font-semibold text-primary">
                    {r.milkDays ? litres(r.milkTotal) : "—"}
                  </td>
                  <td>{r.milkDays ? formatNumber(r.milkAvg) : "—"}</td>
                  <td>{r.healthCount || "—"}</td>
                  <td>{r.healthCost ? rs(r.healthCost) : "—"}</td>
                  <td>
                    <BreedingBadge status={r.breeding} due={r.expectedBirth} />
                  </td>
                  <td className="text-xs text-ink/60">
                    {r.lastHealth ? formatDate(r.lastHealth, lang) : "—"}
                  </td>
                </tr>
              ))}
            </Table>
            {paged.pager}
          </>
        ) : (
          <Empty />
        )}
      </Section>
    </div>
  );
}

/* ---------------------------------------------------------------- breeding */

function BreedingView({ query }: { query: ReportQuery }) {
  const { t, lang } = useI18n();
  const { data, error, refetch } = useReport<BreedingReport>("breeding", query);
  const open = usePaged(data?.open ?? []);
  if (!data) return <Loading error={error} refetch={() => void refetch()} />;
  const checks = data.counts.pregnant + data.counts.notPregnant;

  return (
    <div className="min-w-0 space-y-4">
      <StatStrip
        items={[
          {
            label: t("rep.conception"),
            value:
              data.conceptionRate === null ? "—" : `${data.conceptionRate}%`,
            hint: checks
              ? t("rep.conceptionHint", { p: data.counts.pregnant, n: checks })
              : undefined,
          },
          {
            label: t("rep.pregnantNow"),
            value: data.pregnant.length,
            hint: data.dueSoon
              ? `${data.dueSoon} · ${t("rep.dueSoon", { n: data.rules.dueSoonDays })}`
              : undefined,
          },
          { label: t("rep.awaiting"), value: data.awaitingCheck.length },
          {
            label: t("rep.births"),
            value: data.counts.births,
            hint: data.counts.offspring
              ? t("rep.offspring", { n: data.counts.offspring })
              : undefined,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Section
          icon={<BreedingIcon className="size-4" />}
          title={t("rep.pregnantList")}
        >
          {data.pregnant.length ? (
            <Rows
              items={data.pregnant.map((p, i) => ({
                key: `${p.animal?.id}-${i}`,
                start: <AnimalCell animal={p.animal} />,
                sub: p.expectedBirth
                  ? t("rep.due", { date: formatDate(p.expectedBirth, lang) })
                  : undefined,
                end:
                  p.daysToBirth === null ? null : (
                    <span
                      className={`text-xs font-semibold ${
                        p.daysToBirth < 0
                          ? "text-danger"
                          : p.daysToBirth <= data.rules.dueSoonDays
                            ? "text-warn"
                            : "text-ink/60"
                      }`}
                    >
                      {p.daysToBirth < 0
                        ? t("rep.daysPast", { n: -p.daysToBirth })
                        : t("rep.daysLeft", { n: p.daysToBirth })}
                    </span>
                  ),
              }))}
            />
          ) : (
            <Empty />
          )}
        </Section>

        <Section title={t("rep.awaiting")}>
          {data.awaitingCheck.length ? (
            <Rows
              items={data.awaitingCheck.map((p, i) => ({
                key: `${p.animal?.id}-${i}`,
                start: <AnimalCell animal={p.animal} />,
                sub: p.inseminatedOn
                  ? t("rep.inseminatedOn", {
                      date: formatDate(p.inseminatedOn, lang),
                    })
                  : undefined,
                end: p.checkDate ? (
                  <span className="text-xs text-ink/60">
                    {t("rep.checkOn", { date: formatDate(p.checkDate, lang) })}
                  </span>
                ) : null,
              }))}
            />
          ) : (
            <Empty />
          )}
        </Section>

        <Section
          title={t("rep.repeat")}
          description={t("rep.repeatHint", {
            n: data.rules.repeatBreederInseminations,
          })}
        >
          {data.repeatBreeders.length ? (
            <Rows
              items={data.repeatBreeders.map((p, i) => ({
                key: `${p.animal?.id}-${i}`,
                start: <AnimalCell animal={p.animal} />,
                sub: p.lastDate ? formatDate(p.lastDate, lang) : undefined,
                end: (
                  <span className="text-xs font-semibold text-danger">
                    {t("rep.failed", { n: p.failedInseminations })}
                  </span>
                ),
              }))}
            />
          ) : (
            <Empty>{t("rep.allClear")}</Empty>
          )}
        </Section>

        <Section
          title={t("rep.openList")}
          description={t("rep.openHint", { n: data.rules.openDays })}
        >
          {data.open.length ? (
            <>
              <Rows
                items={open.rows.map((p, i) => ({
                  key: `${p.animal?.id}-${i}`,
                  start: <AnimalCell animal={p.animal} />,
                  sub: p.lastEvent
                    ? `${breedingLabel(t, p.lastEvent.type)} · ${formatDate(p.lastEvent.date, lang)}`
                    : t("rep.noRecord"),
                  end:
                    p.daysOpen === null ? null : (
                      <span className="text-xs text-warn">
                        {t("rep.daysAgo", { n: p.daysOpen })}
                      </span>
                    ),
                }))}
              />
              {open.pager}
            </>
          ) : (
            <Empty>{t("rep.allClear")}</Empty>
          )}
        </Section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Section title={t("rep.breedingWork")}>
          <Bars
            items={[
              ["heat", t("rep.heats"), data.counts.heat],
              ["ins", t("rep.inseminations"), data.counts.insemination],
              ["preg", t("rep.pregnantConfirmed"), data.counts.pregnant],
              ["notp", t("rep.notPregnant"), data.counts.notPregnant],
              ["birth", t("rep.births"), data.counts.births],
            ].map(([key, label, n]) => ({
              key: String(key),
              label,
              value: Number(n),
              text: n,
            }))}
          />
        </Section>
        <Section title={t("rep.birthsList")}>
          {data.births.length ? (
            <Rows
              items={data.births.map((b, i) => ({
                key: `${b.animal?.id}-${i}`,
                start: <AnimalCell animal={b.animal} />,
                sub: formatDate(b.date, lang),
                end: b.offspring ? (
                  <span className="text-xs text-ink/60">
                    {t("rep.offspring", { n: b.offspring })}
                  </span>
                ) : null,
              }))}
            />
          ) : (
            <Empty />
          )}
        </Section>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- medical */

function GapList({
  items,
}: {
  items: Array<{
    animal: ReportAnimal | null;
    last: string | null;
    days: number | null;
  }>;
}) {
  const { t, lang } = useI18n();
  const paged = usePaged(items, 8);
  if (!items.length) return <Empty>{t("rep.allClear")}</Empty>;
  return (
    <>
      <Rows
        items={paged.rows.map((g, i) => ({
          key: `${g.animal?.id}-${i}`,
          start: <AnimalCell animal={g.animal} />,
          sub: g.last ? formatDate(g.last, lang) : t("rep.never"),
          end:
            g.days === null ? (
              <span className="text-xs font-semibold text-danger">
                {t("rep.never")}
              </span>
            ) : (
              <span className="text-xs text-warn">
                {t("rep.daysAgo", { n: g.days })}
              </span>
            ),
        }))}
      />
      {paged.pager}
    </>
  );
}

function MedicalView({ query }: { query: ReportQuery }) {
  const { t, lang } = useI18n();
  const { data, error, refetch } = useReport<MedicalReport>("medical", query);
  const records = usePaged(data?.records ?? []);
  if (!data) return <Loading error={error} refetch={() => void refetch()} />;

  return (
    <div className="min-w-0 space-y-4">
      <StatStrip
        items={[
          { label: t("rep.medCount"), value: data.count },
          { label: t("rep.healthCost"), value: rs(data.cost) },
          { label: t("rep.treated"), value: data.treatedAnimals },
          {
            label: t("rep.noVacc", { n: data.rules.vaccinationGapDays }),
            value: data.noVaccination.length,
            alert: data.noVaccination.length > 0,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Section
          icon={<HealthIcon className="size-4" />}
          title={t("rep.byType")}
        >
          <Bars
            items={Object.entries(data.byType).map(([type, v]) => ({
              key: type,
              label: healthLabel(t, type),
              value: v.count,
              text: (
                <>
                  {v.count}
                  {v.cost ? (
                    <span className="ms-2 text-xs text-ink/50">
                      {rs(v.cost)}
                    </span>
                  ) : null}
                </>
              ),
            }))}
          />
        </Section>

        <Section title={t("rep.byAnimal")}>
          {data.byAnimal.length ? (
            <Rows
              items={data.byAnimal.map((a, i) => ({
                key: `${a.animal?.id}-${i}`,
                start: <AnimalCell animal={a.animal} />,
                sub: t("rep.times", { n: a.count }),
                end: (
                  <span className="font-semibold text-primary">
                    {rs(a.cost)}
                  </span>
                ),
              }))}
            />
          ) : (
            <Empty />
          )}
        </Section>

        <Section title={t("rep.medicines")}>
          {data.medicines.length ? (
            <Rows
              items={data.medicines.map((m) => ({
                key: m.name,
                start: m.name,
                sub: t("rep.times", { n: m.count }),
                end: m.cost ? (
                  <span className="text-ink/70">{rs(m.cost)}</span>
                ) : null,
              }))}
            />
          ) : (
            <Empty />
          )}
        </Section>

        <Section title={t("rep.vets")}>
          {data.vets.length ? (
            <Rows
              items={data.vets.map((v) => ({
                key: v.name,
                start: v.name,
                end: (
                  <span className="text-ink/70">
                    {t("rep.times", { n: v.count })}
                  </span>
                ),
              }))}
            />
          ) : (
            <Empty />
          )}
        </Section>

        <Section title={t("rep.noVacc", { n: data.rules.vaccinationGapDays })}>
          <GapList items={data.noVaccination} />
        </Section>

        <Section title={t("rep.noDeworm", { n: data.rules.dewormingGapDays })}>
          <GapList items={data.noDeworming} />
        </Section>
      </div>

      <Section title={t("rep.records")}>
        {data.records.length ? (
          <>
            <Table
              minWidth="36rem"
              head={[
                t("rep.animal"),
                t("rep.date"),
                t("rep.type"),
                t("rep.medicine"),
                t("rep.cost"),
              ]}
            >
              {records.rows.map((h) => (
                <tr key={h.id}>
                  <td>
                    <AnimalCell animal={h.animal} />
                    {h.title ? (
                      <div className="text-xs text-ink/50">{h.title}</div>
                    ) : null}
                  </td>
                  <td className="text-xs text-ink/70">
                    {formatDate(h.date, lang)}
                  </td>
                  <td>{healthLabel(t, h.type)}</td>
                  <td className="text-ink/70">{h.medicine || "—"}</td>
                  <td>{h.cost ? rs(h.cost) : "—"}</td>
                </tr>
              ))}
            </Table>
            {records.pager}
          </>
        ) : (
          <Empty />
        )}
      </Section>
    </div>
  );
}
