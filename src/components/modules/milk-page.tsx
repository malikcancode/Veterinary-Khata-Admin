"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { animalsApi, errorMessage, isQueued, milkApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import {
  addDaysKey,
  formatDate,
  formatNumber,
  idOf,
  refOf,
  todayKey,
} from "@/lib/format";
import { speciesLabel } from "@/lib/labels";
import type { AnimalRef, Species } from "@/types/api";
import { MilkChart } from "@/components/charts/milk-chart";
import {
  ChevronIcon,
  DoneIcon,
  MilkIcon,
  SearchIcon,
  TrendDownIcon,
  TrendUpIcon,
} from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  SkeletonRows,
} from "@/components/ui/feedback";
import { Input, inputClass } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { FilterChips, StatStrip } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";

type Row = { morning: string; evening: string };

const PAGE_SIZE = 5;

export function MilkPage() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const params = useSearchParams();
  const focusAnimal = params.get("animal") ?? "";
  const [date, setDate] = useState(todayKey());
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState<Species | "">("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [page, setPage] = useState(1);

  const animalsQ = useQuery(["animals", "milkable"], () =>
    animalsApi.list({ milkable: true, limit: 500 }),
  );
  const dayQ = useQuery(["milk", "day", date], () =>
    milkApi.list({ date, limit: 1000 }),
  );
  const statsQ = useQuery(["milk", "stats"], () => milkApi.stats());

  const animals = useMemo(() => {
    const list = animalsQ.data?.items ?? [];
    return focusAnimal
      ? [...list].sort((a) => (a.id === focusAnimal ? -1 : 0))
      : list;
  }, [animalsQ.data, focusAnimal]);

  // Load the saved values for the chosen day into the entry grid.
  const [loadedFrom, setLoadedFrom] = useState(dayQ.data);
  if (loadedFrom !== dayQ.data) {
    setLoadedFrom(dayQ.data);
    const next: Record<string, Row> = {};
    for (const rec of dayQ.data?.items ?? []) {
      next[idOf(rec.animal as string | AnimalRef)] = {
        morning: rec.morning ? String(rec.morning) : "",
        evening: rec.evening ? String(rec.evening) : "",
      };
    }
    setRows(next);
    setDirty(new Set());
  }

  const savedAlerts = useMemo(() => {
    const map = new Map<string, number>();
    for (const rec of dayQ.data?.items ?? []) {
      if (rec.dropAlert?.percent)
        map.set(idOf(rec.animal as string | AnimalRef), rec.dropAlert.percent);
    }
    return map;
  }, [dayQ.data]);

  // Animals already saved for this day (used by the "Not recorded yet" filter;
  // based on saved data so a row does not vanish while you type in it).
  const recordedIds = useMemo(
    () =>
      new Set(
        (dayQ.data?.items ?? [])
          .filter((rec) => (rec.morning ?? 0) > 0 || (rec.evening ?? 0) > 0)
          .map((rec) => idOf(rec.animal as string | AnimalRef)),
      ),
    [dayQ.data],
  );

  const speciesOptions = useMemo(() => {
    const counts = new Map<Species, number>();
    for (const a of animals)
      counts.set(a.species, (counts.get(a.species) ?? 0) + 1);
    return [...counts.entries()];
  }, [animals]);

  const needle = search.trim().toLowerCase();
  const filtered = animals.filter(
    (a) =>
      (!speciesFilter || a.species === speciesFilter) &&
      (!needle ||
        a.tag.toLowerCase().includes(needle) ||
        (a.name ?? "").toLowerCase().includes(needle)) &&
      (!onlyMissing || !recordedIds.has(a.id)),
  );
  const filtering = Boolean(speciesFilter || needle || onlyMissing);
  function clearFilters() {
    setSpeciesFilter("");
    setOnlyMissing(false);
    setSearch("");
    setPage(1);
  }
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const missingCount = animals.filter((a) => !recordedIds.has(a.id)).length;

  function update(id: string, key: keyof Row, value: string) {
    setRows((r) => ({
      ...r,
      [id]: { ...(r[id] ?? { morning: "", evening: "" }), [key]: value },
    }));
    setDirty((d) => new Set(d).add(id));
  }

  const dayTotal = Object.values(rows).reduce(
    (s, r) => s + (Number(r.morning) || 0) + (Number(r.evening) || 0),
    0,
  );

  async function onSave(e: FormEvent) {
    e.preventDefault();
    const entries = [...dirty]
      .map((id) => ({ id, row: rows[id] }))
      .filter(({ row }) => row)
      .map(({ id, row }) => ({
        animal: id,
        morning: row.morning === "" ? 0 : Number(row.morning),
        evening: row.evening === "" ? 0 : Number(row.evening),
      }));
    if (
      entries.some(
        (x) =>
          Number.isNaN(x.morning) ||
          Number.isNaN(x.evening) ||
          x.morning < 0 ||
          x.evening < 0,
      )
    ) {
      toast("Litres must be positive numbers", "error");
      return;
    }
    if (!entries.length) return;
    setSaving(true);
    try {
      const result = await milkApi.saveDay(date, entries);
      invalidate("milk", "dashboard", "animal");
      if (isQueued(result)) {
        toast(t("common.queued"), "info");
        setDirty(new Set());
        return;
      }
      const drops = result.results.filter((r) => r.dropAlert);
      toast(t("milkPage.saved", { n: entries.length }));
      if (drops.length)
        toast(t("dashboard.dropAlerts", { n: drops.length }), "error");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  const stats = statsQ.data;

  return (
    <PageShell
      quiet
      title={t("milkPage.title")}
      description={t("milkPage.subtitle")}
      help="milk"
    >
      <StatStrip
        items={[
          {
            label: t("milkPage.todayTotal"),
            value: stats ? `${formatNumber(stats.today.total)} L` : "–",
            hint:
              stats?.changePercent !== null &&
              stats?.changePercent !== undefined ? (
                <span
                  className={`inline-flex items-center gap-0.5 font-semibold ${stats.changePercent < 0 ? "text-danger" : "text-ok"}`}
                >
                  {stats.changePercent < 0 ? (
                    <TrendDownIcon className="size-3.5" />
                  ) : (
                    <TrendUpIcon className="size-3.5" />
                  )}
                  {stats.changePercent > 0 ? "+" : ""}
                  {stats.changePercent}% {t("dashboard.vsYesterday")}
                </span>
              ) : null,
          },
          {
            label: t("milkPage.milking"),
            value: stats
              ? `${stats.today.animals} / ${animalsQ.data?.total ?? 0}`
              : "–",
          },
          {
            label: t("milkPage.rangeTotal"),
            value: stats ? `${formatNumber(stats.rangeTotal)} L` : "–",
          },
          {
            label: t("milkPage.alerts"),
            value: stats?.alerts.length ?? "–",
            alert: Boolean(stats?.alerts.length),
          },
        ]}
      />

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.15fr_1fr] xl:items-start">
        <Card className="max-sm:p-4">
          <div className="mb-3 flex flex-col gap-2.5 sm:mb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink sm:text-base">
                <MilkIcon className="size-4 text-ink/55" />
                {t("milkPage.entry")}
              </h2>
              <p className="mt-0.5 text-[0.7rem] leading-4 text-ink/55 sm:text-xs">
                {t("milkPage.entryHint")}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDate((d) => addDaysKey(d, -1))}
                aria-label={t("milkPage.prevDay")}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink/70 ring-1 ring-neutral/15 hover:bg-surface hover:text-ink"
              >
                <ChevronIcon className="size-4 rotate-180 rtl:rotate-0" />
              </button>
              <input
                type="date"
                aria-label={t("common.date")}
                value={date}
                max={todayKey()}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                className={`${inputClass} h-9 w-auto min-w-0 flex-1 px-2 text-center text-xs sm:w-36 sm:flex-none`}
              />
              <button
                type="button"
                onClick={() =>
                  setDate((d) => (d < todayKey() ? addDaysKey(d, 1) : d))
                }
                disabled={date >= todayKey()}
                aria-label={t("milkPage.nextDay")}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink/70 ring-1 ring-neutral/15 hover:bg-surface hover:text-ink disabled:opacity-35"
              >
                <ChevronIcon className="size-4 rtl:rotate-180" />
              </button>
              {date !== todayKey() ? (
                <button
                  type="button"
                  onClick={() => setDate(todayKey())}
                  className="h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-secondary hover:bg-secondary/10"
                >
                  {t("common.today")}
                </button>
              ) : null}
            </div>
          </div>

          {animalsQ.error && !animalsQ.data ? (
            <ErrorState
              error={animalsQ.error}
              onRetry={() => void animalsQ.refetch()}
            />
          ) : null}
          {animalsQ.loading && !animalsQ.data ? (
            <SkeletonRows rows={4} />
          ) : animals.length === 0 ? (
            <EmptyState>{t("milkPage.noAnimals")}</EmptyState>
          ) : (
            <form onSubmit={onSave}>
              <div className="mb-3 space-y-2.5">
                <label className="relative block">
                  <span className="sr-only">
                    {t("milkPage.searchPlaceholder")}
                  </span>
                  <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink/45" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder={t("milkPage.searchPlaceholder")}
                    className={`${inputClass} h-10 ps-9`}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {speciesOptions.length > 1 ? (
                    <FilterChips<string>
                      label={t("field.species")}
                      // "All" is only highlighted when nothing at all is filtered.
                      value={
                        !speciesFilter && onlyMissing ? "-" : speciesFilter
                      }
                      onChange={(v) => {
                        if (v === "") clearFilters();
                        else setSpeciesFilter(v as Species);
                        setPage(1);
                      }}
                      options={[
                        {
                          value: "",
                          label: t("common.all"),
                          count: animals.length,
                        },
                        ...speciesOptions.map(([sp, n]) => ({
                          value: sp,
                          label: speciesLabel(t, sp),
                          count: n,
                        })),
                      ]}
                    />
                  ) : null}
                  <button
                    type="button"
                    aria-pressed={onlyMissing}
                    onClick={() => {
                      setOnlyMissing((v) => !v);
                      setPage(1);
                    }}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors sm:text-[0.8rem] ${
                      onlyMissing
                        ? "bg-secondary font-semibold text-white"
                        : "bg-paper text-ink/75 ring-1 ring-neutral/10 hover:text-ink"
                    }`}
                  >
                    {onlyMissing ? <DoneIcon className="size-3.5" /> : null}
                    {t("milkPage.notRecorded")}
                    <span
                      className={`rounded-full px-1.5 text-[0.65rem] ${onlyMissing ? "bg-ink/10" : "bg-paper"}`}
                    >
                      {missingCount}
                    </span>
                  </button>
                </div>
              </div>

              {filtering ? (
                <div className="mb-2 flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-1.5 text-xs text-ink/70">
                  <span>
                    {t("milkPage.showingFiltered", {
                      n: filtered.length,
                      total: animals.length,
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="shrink-0 font-semibold text-secondary hover:underline"
                  >
                    {t("milkPage.clearFilters")}
                  </button>
                </div>
              ) : null}

              {filtered.length === 0 ? (
                <p className="rounded-xl bg-surface px-3 py-6 text-center text-xs text-ink/60 sm:text-sm">
                  {t("milkPage.noMatch")}
                </p>
              ) : (
                <>
                  <div className="mb-2 grid grid-cols-[1fr_4.5rem_4.5rem] gap-2 px-1 text-xs font-semibold text-ink/60 sm:grid-cols-[1fr_7rem_7rem_4rem]">
                    <span>{t("common.animal")}</span>
                    <span>{t("field.morning")}</span>
                    <span>{t("field.evening")}</span>
                    <span className="hidden text-end sm:block">
                      {t("milkPage.total")}
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {visible.map((a) => {
                      const row = rows[a.id] ?? { morning: "", evening: "" };
                      const total =
                        (Number(row.morning) || 0) + (Number(row.evening) || 0);
                      const drop = savedAlerts.get(a.id);
                      return (
                        <li
                          key={a.id}
                          className={`grid grid-cols-[1fr_4.5rem_4.5rem] items-center gap-2 rounded-xl px-1 py-1 sm:grid-cols-[1fr_7rem_7rem_4rem] ${
                            a.id === focusAnimal ? "bg-secondary/10" : ""
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-ink sm:text-sm">
                              Tag {a.tag}
                              {a.name ? ` · ${a.name}` : ""}
                            </p>
                            <p className="flex items-center gap-1.5 truncate text-[0.7rem] text-ink/55 sm:text-xs">
                              {speciesLabel(t, a.species)}
                              {drop ? (
                                <Badge tone="danger">
                                  {t("milkPage.dropBadge", { n: drop })}
                                </Badge>
                              ) : null}
                            </p>
                          </div>
                          <Input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max="200"
                            step="0.1"
                            aria-label={`${t("field.morning")} Tag ${a.tag}`}
                            value={row.morning}
                            onChange={(e) =>
                              update(a.id, "morning", e.target.value)
                            }
                            className="h-9 px-2 text-center text-xs sm:h-10 sm:text-sm"
                          />
                          <Input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max="200"
                            step="0.1"
                            aria-label={`${t("field.evening")} Tag ${a.tag}`}
                            value={row.evening}
                            onChange={(e) =>
                              update(a.id, "evening", e.target.value)
                            }
                            className="h-9 px-2 text-center text-xs sm:h-10 sm:text-sm"
                          />
                          <span className="hidden text-end text-sm font-semibold text-ink tabular-nums sm:block">
                            {total ? formatNumber(total) : "–"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {pageCount > 1 ? (
                    <Pagination
                      page={currentPage}
                      pageCount={pageCount}
                      from={(currentPage - 1) * PAGE_SIZE + 1}
                      to={(currentPage - 1) * PAGE_SIZE + visible.length}
                      total={filtered.length}
                      onChange={setPage}
                    />
                  ) : null}
                </>
              )}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-neutral/10 pt-4">
                <div className="min-w-0 text-xs text-ink/70 sm:text-sm">
                  <p>
                    {formatDate(date, lang)} · {t("milkPage.total")}{" "}
                    <span className="font-semibold text-ink tabular-nums">
                      {formatNumber(dayTotal)} L
                    </span>
                  </p>
                  {dirty.size ? (
                    <p className="font-medium text-warn">
                      {t("milkPage.unsaved", { n: dirty.size })}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="submit"
                  size="sm"
                  loading={saving}
                  disabled={dirty.size === 0}
                  className="shrink-0 sm:h-11 sm:px-4 sm:text-sm"
                >
                  {t("milkPage.saveDay")}
                </Button>
              </div>
            </form>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="max-sm:p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink sm:text-base">
              {t("milkPage.trend")}
            </h2>
            {stats ? (
              <MilkChart data={stats.series} lang={lang} />
            ) : (
              <SkeletonRows rows={3} />
            )}
          </Card>

          <Card className="max-sm:p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink sm:text-base">
              {t("milkPage.alerts")}
            </h2>
            {!stats ? (
              <SkeletonRows rows={2} />
            ) : stats.alerts.length === 0 ? (
              <p className="text-sm text-ink/65">{t("milkPage.alertsEmpty")}</p>
            ) : (
              <ul className="space-y-2">
                {stats.alerts.map((alert) => {
                  const a = refOf<AnimalRef>(
                    alert.animal as AnimalRef | string,
                  );
                  return (
                    <li
                      key={alert.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-3 py-2.5 text-sm"
                    >
                      <div>
                        {a ? (
                          <Link
                            href={`/animals/${a.id}`}
                            className="font-semibold text-ink hover:underline"
                          >
                            Tag {a.tag}
                            {a.name ? ` · ${a.name}` : ""}
                          </Link>
                        ) : null}
                        <p className="text-xs text-ink/65">
                          {formatDate(alert.date, lang)} ·{" "}
                          {formatNumber(alert.total)} L vs{" "}
                          {formatNumber(alert.dropAlert?.baseline)} L
                        </p>
                      </div>
                      <Badge tone="danger">-{alert.dropAlert?.percent}%</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="max-sm:p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink sm:text-base">
              {t("milkPage.perAnimal")}
            </h2>
            {stats?.perAnimal.length ? (
              <ul className="space-y-2.5">
                {stats.perAnimal.slice(0, 10).map((row) => {
                  const max = stats.perAnimal[0]?.total || 1;
                  return (
                    <li key={row.animal.id}>
                      <div className="mb-1 flex justify-between gap-3 text-sm">
                        <Link
                          href={`/animals/${row.animal.id}`}
                          className="truncate font-medium text-ink hover:underline"
                        >
                          Tag {row.animal.tag}
                          {row.animal.name ? ` · ${row.animal.name}` : ""}
                        </Link>
                        <span className="shrink-0 text-ink/70 tabular-nums">
                          {formatNumber(row.total)} L ·{" "}
                          {formatNumber(row.average)} {t("milkPage.avg")}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface">
                        <div
                          className="bar-fill h-full rounded-full bg-secondary"
                          style={{ width: `${(row.total / max) * 100}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-ink/65">
                {stats ? t("detail.noMilk") : ""}
              </p>
            )}
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
