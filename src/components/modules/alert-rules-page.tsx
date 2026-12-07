"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { errorMessage, settingsApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import type { SettingsResponse } from "@/types/api";
import { BellIcon, MilkIcon } from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { ErrorState, LoadingBlock } from "@/components/ui/feedback";
import { inputClass } from "@/components/ui/field";
import { SaveBar, Section } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";

const LEAD_CHOICES = [1, 2, 3, 5, 7, 14, 30];
const MAX_LEADS = 5;

type Draft = { leads: number[]; drop: string; baseline: string };

export function AlertRulesPage() {
  const { t } = useI18n();
  const { data, error, refetch } = useQuery(["settings"], () =>
    settingsApi.get(),
  );

  return (
    <PageShell
      quiet
      help="alerts"
      title={t("nav.alerts")}
      description={t("alertsPage.subtitle")}
    >
      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : null}
      {data ? (
        <AlertRulesForm key={data.settings.id} data={data} />
      ) : !error ? (
        <LoadingBlock />
      ) : null}
    </PageShell>
  );
}

const fromSettings = (s: SettingsResponse["settings"]): Draft => ({
  leads: [...s.reminderLeadDays].sort((a, b) => b - a),
  drop: String(s.milkDropPercent),
  baseline: String(s.milkBaselineDays),
});

function AlertRulesForm({ data }: { data: SettingsResponse }) {
  const { t } = useI18n();
  const toast = useToast();
  const [saved, setSaved] = useState<Draft>(() => fromSettings(data.settings));
  const [draft, setDraft] = useState<Draft>(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const choices = [...new Set([...LEAD_CHOICES, ...saved.leads])].sort(
    (a, b) => a - b,
  );
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const daysLabel = (n: number) =>
    n === 1 ? t("alertsPage.oneDay") : t("alertsPage.nDays", { n });

  function toggleLead(n: number) {
    setErrors((e) => ({ ...e, leads: "" }));
    setDraft((d) => {
      if (d.leads.includes(n))
        return { ...d, leads: d.leads.filter((x) => x !== n) };
      if (d.leads.length >= MAX_LEADS) return d;
      return { ...d, leads: [...d.leads, n].sort((a, b) => b - a) };
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!draft.leads.length) next.leads = t("alertsPage.pickOne");
    const drop = Number(draft.drop);
    if (!Number.isInteger(drop) || drop < 5 || drop > 90) next.drop = "5–90";
    const base = Number(draft.baseline);
    if (!Number.isInteger(base) || base < 3 || base > 30)
      next.baseline = "3–30";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      await settingsApi.update({
        reminderLeadDays: draft.leads,
        milkDropPercent: drop,
        milkBaselineDays: base,
      });
      setSaved(draft);
      invalidate("settings", "dashboard");
      toast(t("settingsPage.saved"));
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  }

  const suffixInput = (
    id: string,
    value: string,
    onChange: (v: string) => void,
    suffix: string,
    min: number,
    max: number,
    error?: string,
  ) => (
    <div className="relative">
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(e) => {
          setErrors((er) => ({ ...er, [id]: "" }));
          onChange(e.target.value);
        }}
        className={`${inputClass} h-10 pe-12 tabular-nums`}
      />
      <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-ink/50">
        {suffix}
      </span>
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Section
          icon={<BellIcon className="size-4" />}
          title={t("alertsPage.reminderTitle")}
          description={t("alertsPage.reminderHint")}
        >
          <p className="mb-2 text-xs font-medium text-ink/70">
            {t("alertsPage.leadPick")}
          </p>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={t("alertsPage.leadPick")}
          >
            {choices.map((n) => {
              const on = draft.leads.includes(n);
              const full = !on && draft.leads.length >= MAX_LEADS;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={on}
                  disabled={full}
                  onClick={() => toggleLead(n)}
                  className={`inline-flex h-8 items-center rounded-full px-3 text-xs font-medium transition-colors disabled:opacity-40 ${
                    on
                      ? "bg-primary text-white"
                      : "bg-surface text-ink/75 hover:text-ink"
                  }`}
                >
                  {daysLabel(n)}
                </button>
              );
            })}
          </div>
          {errors.leads ? (
            <p className="mt-2 text-xs font-medium text-danger" role="alert">
              {errors.leads}
            </p>
          ) : (
            <p className="mt-2 text-[0.7rem] text-ink/50">
              {t("alertsPage.leadMax", { n: MAX_LEADS })}
            </p>
          )}

          {draft.leads.length ? (
            <ol className="mt-4 space-y-1.5 border-t border-neutral/10 pt-3 text-xs text-ink/75">
              {draft.leads.map((d) => (
                <li key={d} className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-secondary" />
                  {t("alertsPage.stage", { n: d })}
                </li>
              ))}
              <li className="flex items-center gap-2 text-ink/55">
                <span className="size-1.5 shrink-0 rounded-full bg-neutral/30" />
                {t("alertsPage.overdueNote")}
              </li>
            </ol>
          ) : null}

          <p className="mt-4 text-[0.7rem] text-ink/55">
            {t("alertsPage.channelsNote")}{" "}
            <Link
              href="/settings"
              className="font-semibold text-secondary hover:underline"
            >
              {t("nav.settings")} →
            </Link>
          </p>
        </Section>

        <Section
          icon={<MilkIcon className="size-4" />}
          title={t("alertsPage.milkTitle")}
          description={t("alertsPage.milkHint")}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="drop"
                className="mb-1 block text-xs font-medium text-ink/70"
              >
                {t("alertsPage.dropLabel")}
              </label>
              {suffixInput(
                "drop",
                draft.drop,
                (v) => setDraft((d) => ({ ...d, drop: v })),
                "%",
                5,
                90,
                errors.drop,
              )}
              {errors.drop ? (
                <p className="mt-1 text-[0.7rem] font-medium text-danger">
                  {errors.drop}
                </p>
              ) : null}
            </div>
            <div>
              <label
                htmlFor="baseline"
                className="mb-1 block text-xs font-medium text-ink/70"
              >
                {t("alertsPage.baselineLabel")}
              </label>
              {suffixInput(
                "baseline",
                draft.baseline,
                (v) => setDraft((d) => ({ ...d, baseline: v })),
                t("common.daysShort"),
                3,
                30,
                errors.baseline,
              )}
              {errors.baseline ? (
                <p className="mt-1 text-[0.7rem] font-medium text-danger">
                  {errors.baseline}
                </p>
              ) : null}
            </div>
          </div>
          <p className="mt-4 rounded-xl bg-surface px-3 py-2.5 text-xs leading-5 text-ink/75">
            {t("alertsPage.milkExample", {
              pct: draft.drop || "–",
              days: draft.baseline || "–",
            })}
          </p>
        </Section>
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        saveLabel={t("common.save")}
        unsavedLabel={t("common.unsaved")}
        discardLabel={t("common.discard")}
        onDiscard={() => {
          setDraft(saved);
          setErrors({});
        }}
      />
    </form>
  );
}
