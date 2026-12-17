"use client";

import { useState, type FormEvent } from "react";
import { errorMessage, financeApi, isQueued } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/en";
import {
  addDaysKey,
  addMonthsKey,
  formatDate,
  formatMoney,
  formatNumber,
  todayKey,
} from "@/lib/format";
import type { Expense } from "@/types/api";
import { FinanceChart } from "@/components/charts/finance-chart";
import { MilkIcon, PlusIcon, TrashIcon, WalletIcon } from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SkeletonRows,
} from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { FilterChips, StatStrip } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";

/** Ready-made expense types; anything else is typed by the owner. */
const PRESETS = ["fodder", "feed", "medicine", "labour", "utilities", "other"] as const;
const CUSTOM = "__custom";

type Period = "month" | "30d" | "6m" | "year";

const PAGE_SIZE = 8;

function rangeFor(period: Period) {
  const today = todayKey();
  const monthStart = `${today.slice(0, 8)}01`;
  switch (period) {
    case "month":
      return { from: monthStart, to: today, group: "day" as const };
    case "30d":
      return { from: addDaysKey(today, -29), to: today, group: "day" as const };
    case "6m":
      return { from: addMonthsKey(monthStart, -5), to: today, group: "month" as const };
    case "year":
      return { from: `${today.slice(0, 4)}-01-01`, to: today, group: "month" as const };
  }
}

export function FinancePage() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [period, setPeriod] = useState<Period>("month");
  const [page, setPage] = useState(1);
  const range = rangeFor(period);

  const summaryQ = useQuery(["finance", "summary", range], () =>
    financeApi.summary(range),
  );
  const expensesQ = useQuery(["finance", "expenses", range.from, range.to, page], () =>
    financeApi.expenses({ from: range.from, to: range.to, page, limit: PAGE_SIZE }),
  );
  const summary = summaryQ.data;

  const catLabel = (category: string) =>
    (PRESETS as readonly string[]).includes(category)
      ? t(`finance.cat.${category}` as MessageKey)
      : category;

  /* ---- milk price ---- */
  const [priceText, setPriceText] = useState<string | null>(null);
  const [savingPrice, setSavingPrice] = useState(false);
  // A price saved offline, waiting to sync.
  const [pendingPrice, setPendingPrice] = useState<number | null>(null);
  // Once synced data arrives with that price, stop showing it as waiting.
  if (pendingPrice !== null && summary?.price === pendingPrice) setPendingPrice(null);
  const priceValue =
    priceText ??
    (pendingPrice !== null
      ? String(pendingPrice)
      : summary?.price != null
        ? String(summary.price)
        : "");

  async function savePrice(e: FormEvent) {
    e.preventDefault();
    const price = Number(priceValue);
    if (priceValue === "" || Number.isNaN(price) || price < 0) {
      toast(t("finance.priceInvalid"), "error");
      return;
    }
    setSavingPrice(true);
    try {
      const result = await financeApi.setMilkPrice(price, todayKey());
      setPriceText(null);
      if (isQueued(result)) {
        // Shown until the sync lands and the page reloads its data.
        setPendingPrice(price);
        toast(t("common.queued"), "info");
        return;
      }
      setPendingPrice(null);
      invalidate("finance");
      toast(t("finance.priceSaved", { price: formatMoney(price) }));
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setSavingPrice(false);
    }
  }

  /* ---- add expense ---- */
  const [date, setDate] = useState(todayKey());
  const [category, setCategory] = useState<string>("fodder");
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [savingExpense, setSavingExpense] = useState(false);
  // Earlier custom types, offered again while typing.
  const usedCustom = (summary?.byCategory ?? [])
    .map((c) => c.category)
    .filter((c) => !(PRESETS as readonly string[]).includes(c));

  async function addExpense(e: FormEvent) {
    e.preventDefault();
    const finalCategory = category === CUSTOM ? customCategory.trim() : category;
    const value = Number(amount);
    if (!finalCategory) {
      toast(t("finance.typeRequired"), "error");
      return;
    }
    if (!amount || Number.isNaN(value) || value <= 0) {
      toast(t("finance.amountInvalid"), "error");
      return;
    }
    setSavingExpense(true);
    try {
      const result = await financeApi.addExpense({
        date,
        category: finalCategory,
        amount: value,
        notes: notes.trim() || undefined,
      });
      setAmount("");
      setNotes("");
      invalidate("finance");
      toast(isQueued(result) ? t("common.queued") : t("finance.expenseSaved"), isQueued(result) ? "info" : undefined);
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setSavingExpense(false);
    }
  }

  /* ---- delete expense ---- */
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await financeApi.removeExpense(toDelete.id);
      invalidate("finance");
      toast(t("finance.expenseDeleted"));
      setToDelete(null);
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setDeleting(false);
    }
  }

  const totals = summary?.totals;
  const expenses = expensesQ.data;
  const pageCount = expenses ? Math.max(1, Math.ceil(expenses.total / PAGE_SIZE)) : 1;
  const categoryMax = summary?.byCategory[0]?.total || 1;

  return (
    <PageShell quiet title={t("finance.title")} description={t("finance.subtitle")} help="finance">
      <div className="mb-3">
        <FilterChips<Period>
          label={t("finance.period")}
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setPage(1);
          }}
          options={[
            { value: "month", label: t("finance.thisMonth") },
            { value: "30d", label: t("finance.last30") },
            { value: "6m", label: t("finance.last6m") },
            { value: "year", label: t("finance.thisYear") },
          ]}
        />
      </div>

      <StatStrip
        items={[
          {
            label: t("finance.income"),
            value: totals ? formatMoney(totals.income) : "–",
            hint: totals ? t("finance.fromLitres", { n: formatNumber(totals.litres) }) : null,
          },
          {
            label: t("finance.expenses"),
            value: totals ? formatMoney(totals.expenses) : "–",
          },
          {
            label: totals && totals.profit < 0 ? t("finance.loss") : t("finance.profit"),
            value: totals ? formatMoney(totals.profit) : "–",
            alert: Boolean(totals && totals.profit < 0),
          },
          {
            label: t("finance.pricePerLitre"),
            value: summary ? (summary.price != null ? formatMoney(summary.price) : t("finance.notSet")) : "–",
            alert: Boolean(summary && summary.price == null),
          },
        ]}
      />

      {summaryQ.error && !summary ? (
        <div className="mt-4">
          <ErrorState error={summaryQ.error} onRetry={() => void summaryQ.refetch()} />
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.25fr] xl:items-start">
        <div className="flex flex-col gap-4">
          {/* Milk price */}
          <Card className="max-sm:p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink sm:text-base">
              <MilkIcon className="size-4 text-ink/55" />
              {t("finance.priceTitle")}
            </h2>
            <p className="mt-0.5 mb-3 text-[0.7rem] leading-4 text-ink/55 sm:text-xs">
              {t("finance.priceHint")}
            </p>
            {summary && summary.price == null ? (
              <p className="mb-3 rounded-xl bg-warn-soft px-3 py-2 text-xs font-medium text-warn">
                {t("finance.priceMissing")}
              </p>
            ) : null}
            <form onSubmit={savePrice} className="flex items-end gap-2">
              <Field label={t("finance.pricePerLitre")} htmlFor="milk-price" className="flex-1">
                <div className="relative">
                  <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm text-ink/50">
                    Rs
                  </span>
                  <Input
                    id="milk-price"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="150"
                    value={priceValue}
                    onChange={(e) => setPriceText(e.target.value)}
                    className="ps-10"
                  />
                </div>
              </Field>
              <Button
                type="submit"
                loading={savingPrice}
                disabled={priceText === null || priceValue === String(summary?.price ?? "")}
              >
                {t("common.save")}
              </Button>
            </form>
            {pendingPrice !== null ? (
              <p className="mt-2 rounded-lg bg-warn-soft px-2.5 py-1.5 text-[0.7rem] font-medium text-warn">
                {t("finance.pricePending", { price: formatMoney(pendingPrice) })}
              </p>
            ) : null}
            {summary && summary.prices.length > 1 ? (
              <p className="mt-2 text-[0.7rem] text-ink/55">
                {t("finance.priceHistory")}{" "}
                {summary.prices
                  .slice(-3)
                  .map((p) => `${formatMoney(p.price)} ${t("finance.since")} ${formatDate(p.from, lang)}`)
                  .join(" · ")}
              </p>
            ) : null}
          </Card>

          {/* Add expense */}
          <Card className="max-sm:p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink sm:text-base">
              <WalletIcon className="size-4 text-ink/55" />
              {t("finance.addExpense")}
            </h2>
            <p className="mt-0.5 mb-3 text-[0.7rem] leading-4 text-ink/55 sm:text-xs">
              {t("finance.addExpenseHint")}
            </p>
            <form onSubmit={addExpense} className="space-y-3">
              <div>
                <p className="mb-1.5 text-sm font-medium text-ink">{t("finance.type")}</p>
                <FilterChips<string>
                  label={t("finance.type")}
                  value={category}
                  onChange={setCategory}
                  options={[
                    ...PRESETS.map((p) => ({ value: p, label: t(`finance.cat.${p}` as MessageKey) })),
                    { value: CUSTOM, label: t("finance.cat.custom") },
                  ]}
                />
                {category === CUSTOM ? (
                  <>
                    <Input
                      autoFocus
                      list="expense-custom-types"
                      maxLength={40}
                      placeholder={t("finance.customPlaceholder")}
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="mt-2"
                      aria-label={t("finance.cat.custom")}
                    />
                    <datalist id="expense-custom-types">
                      {usedCustom.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("finance.amount")} htmlFor="expense-amount">
                  <div className="relative">
                    <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm text-ink/50">
                      Rs
                    </span>
                    <Input
                      id="expense-amount"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder="5000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="ps-10"
                    />
                  </div>
                </Field>
                <Field label={t("common.date")} htmlFor="expense-date">
                  <Input
                    id="expense-date"
                    type="date"
                    max={addDaysKey(todayKey(), 1)}
                    value={date}
                    onChange={(e) => e.target.value && setDate(e.target.value)}
                  />
                </Field>
              </div>
              <Field label={t("common.notes")} htmlFor="expense-notes" optional>
                <Input
                  id="expense-notes"
                  maxLength={300}
                  placeholder={t("finance.notesPlaceholder")}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" loading={savingExpense}>
                  <PlusIcon className="size-4" />
                  {t("finance.saveExpense")}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          {/* Income vs expenses chart */}
          <Card className="max-sm:p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink sm:text-base">
              {t("finance.chartTitle")}
            </h2>
            {summary ? (
              <FinanceChart
                data={summary.series}
                group={summary.group}
                lang={lang}
                labels={{
                  income: t("finance.income"),
                  expenses: t("finance.expenses"),
                  profit: t("finance.profit"),
                  empty: t("finance.chartEmpty"),
                }}
              />
            ) : (
              <SkeletonRows rows={4} />
            )}
          </Card>

          {/* Costs by type */}
          <Card className="max-sm:p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink sm:text-base">
              {t("finance.byType")}
            </h2>
            {!summary ? (
              <SkeletonRows rows={3} />
            ) : summary.byCategory.length === 0 ? (
              <p className="text-sm text-ink/65">{t("finance.noExpenses")}</p>
            ) : (
              <ul
                className={`space-y-2.5 ${
                  // About 4 rows tall, then scroll, so the card stays short.
                  summary.byCategory.length > 4
                    ? "max-h-[10.25rem] overflow-y-auto overscroll-contain pe-2"
                    : ""
                }`}
              >
                {summary.byCategory.map((c) => (
                  <li key={c.category}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-ink">{catLabel(c.category)}</span>
                      <span className="shrink-0 text-ink/70 tabular-nums">
                        {formatMoney(c.total)}
                        {totals?.expenses ? ` · ${Math.round((c.total / totals.expenses) * 100)}%` : ""}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface">
                      <div
                        className="bar-fill h-full rounded-full bg-warn"
                        style={{ width: `${(c.total / categoryMax) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Expense list */}
          <Card className="max-sm:p-4">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink sm:text-base">{t("finance.expenseList")}</h2>
              {expenses ? (
                <span className="text-xs text-ink/60 tabular-nums">
                  {t("finance.total")} {formatMoney(expenses.sum)}
                </span>
              ) : null}
            </div>
            {expensesQ.error && !expenses ? (
              <ErrorState error={expensesQ.error} onRetry={() => void expensesQ.refetch()} />
            ) : !expenses ? (
              <SkeletonRows rows={3} />
            ) : expenses.items.length === 0 ? (
              <EmptyState>{t("finance.noExpenses")}</EmptyState>
            ) : (
              <>
                <ul className="divide-y divide-line">
                  {expenses.items.map((x) => (
                    <li key={x.id} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{catLabel(x.category)}</p>
                        <p className="truncate text-xs text-ink/60">
                          {formatDate(x.date, lang)}
                          {x.notes ? ` · ${x.notes}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                        {formatMoney(x.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setToDelete(x)}
                        aria-label={`${t("common.delete")} ${catLabel(x.category)}`}
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink/50 hover:bg-danger-soft hover:text-danger"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
                {pageCount > 1 ? (
                  <Pagination
                    page={page}
                    pageCount={pageCount}
                    from={(page - 1) * PAGE_SIZE + 1}
                    to={(page - 1) * PAGE_SIZE + expenses.items.length}
                    total={expenses.total}
                    onChange={setPage}
                  />
                ) : null}
              </>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t("finance.deleteTitle")}
        message={
          toDelete
            ? t("finance.deleteMessage", {
                type: catLabel(toDelete.category),
                amount: formatMoney(toDelete.amount),
                date: formatDate(toDelete.date, lang),
              })
            : ""
        }
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setToDelete(null)}
      />
    </PageShell>
  );
}
