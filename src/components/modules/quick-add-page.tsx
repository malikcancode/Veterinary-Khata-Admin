"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  animalsApi,
  breedingApi,
  errorMessage,
  healthApi,
  isQueued,
  milkApi,
  remindersApi,
  scheduleApi,
  settingsApi,
} from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/en";
import { dayKey, formatDate, todayKey } from "@/lib/format";
import {
  breedingLabel,
  healthLabel,
  methodLabel,
  resultLabel,
  spanText,
  speciesLabel,
} from "@/lib/labels";
import { localSuggest } from "@/lib/schedule";
import {
  BREEDING_TYPES,
  HEALTH_TYPES,
  INSEMINATION_METHODS,
  PREGNANCY_RESULTS,
  type BreedingType,
  type HealthType,
  type NewbornDraft,
} from "@/types/api";
import { PageShell } from "@/components/layout/page-shell";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Modal } from "@/components/ui/feedback";
import { Field, Input, Select, TextArea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { BellIcon, QuickAddIcon } from "@/components/icons";

type Activity = BreedingType | HealthType | "milk" | "reminder";

const RECORD_ACTIVITIES: Activity[] = [
  "milk",
  "heat",
  "insemination",
  "pregnancy_check",
  "birth",
  "vaccination",
  "treatment",
  "checkup",
  "deworming",
];
const ACTIVITIES: Activity[] = [...RECORD_ACTIVITIES, "reminder"];
type Mode = "record" | "reminder";

const SUGGESTED_FIELDS = [
  "nextHeatDate",
  "pregnancyCheckDate",
  "expectedBirthDate",
  "nextDueDate",
] as const;
type SuggestedField = (typeof SUGGESTED_FIELDS)[number];

const isBreeding = (a: Activity): a is BreedingType =>
  (BREEDING_TYPES as readonly string[]).includes(a);
const isHealth = (a: Activity): a is HealthType =>
  (HEALTH_TYPES as readonly string[]).includes(a);

type Form = {
  animal: string;
  date: string;
  notes: string;
  // health
  medicine: string;
  dose: string;
  vet: string;
  cost: string;
  repeatEveryDays: string;
  // breeding
  method: string;
  sire: string;
  pregnancyResult: string;
  offspringCount: string;
  // milk
  morning: string;
  evening: string;
  // reminder
  title: string;
} & Record<SuggestedField, string>;

const emptyForm = (animal = ""): Form => ({
  animal,
  date: todayKey(),
  notes: "",
  medicine: "",
  dose: "",
  vet: "",
  cost: "",
  repeatEveryDays: "",
  method: "",
  sire: "",
  pregnancyResult: "",
  offspringCount: "1",
  morning: "",
  evening: "",
  title: "",
  nextHeatDate: "",
  pregnancyCheckDate: "",
  expectedBirthDate: "",
  nextDueDate: "",
});

function activityLabel(t: (k: MessageKey) => string, a: Activity) {
  if (a === "milk") return t("quick.milk");
  if (a === "reminder") return t("quick.reminder");
  return isBreeding(a) ? breedingLabel(t, a) : healthLabel(t, a);
}

export function QuickAddPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();

  const initialActivity = params.get("activity") as Activity | null;
  const [activity, setActivity] = useState<Activity>(
    initialActivity && ACTIVITIES.includes(initialActivity)
      ? initialActivity
      : "vaccination",
  );
  const [form, setForm] = useState<Form>(() =>
    emptyForm(params.get("animal") ?? ""),
  );
  const [touched, setTouched] = useState<Set<SuggestedField>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [newborn, setNewborn] = useState<NewbornDraft | null>(null);
  // Save is confirmed in a sheet that shows the record and each reminder.
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [remindKeys, setRemindKeys] = useState<Set<SuggestedField>>(new Set());
  const [lastRecord, setLastRecord] = useState<Activity>(
    initialActivity && RECORD_ACTIVITIES.includes(initialActivity)
      ? initialActivity
      : "vaccination",
  );
  const mode: Mode = activity === "reminder" ? "reminder" : "record";
  const completesReminderId = params.get("reminder");
  // Only same-app animal pages are accepted as a return target.
  const returnParam = params.get("return") ?? "";
  const returnTo = /^\/(animals\/[\w-]+|dashboard|reminders)$/.test(returnParam)
    ? returnParam
    : "";

  const { data: animalsData } = useQuery(["animals", "active-all"], () =>
    animalsApi.list({ status: "active", limit: 500 }),
  );
  const { data: settingsData } = useQuery(["settings"], () =>
    settingsApi.get(),
  );
  const settings = settingsData?.settings;

  const animals = useMemo(() => {
    const all = animalsData?.items ?? [];
    if (isBreeding(activity)) return all.filter((a) => a.gender === "female");
    if (activity === "milk") {
      return all.filter(
        (a) =>
          a.gender === "female" &&
          (settings?.speciesRules?.[a.species]?.milkTracking ?? true),
      );
    }
    return all;
  }, [animalsData, activity, settings]);
  const selected = animals.find((a) => a.id === form.animal);

  const set = (key: keyof Form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
    if ((SUGGESTED_FIELDS as readonly string[]).includes(key)) {
      setTouched((s) => new Set(s).add(key as SuggestedField));
    }
  };

  // Recompute suggested follow-up dates; never overwrite a date the owner edited.
  useEffect(() => {
    if (
      !form.animal ||
      !form.date ||
      activity === "milk" ||
      activity === "reminder"
    )
      return;
    if (activity === "pregnancy_check" && !form.pregnancyResult) return;
    const repeat = Number(form.repeatEveryDays) || undefined;
    let cancelled = false;
    const apply = (s: Record<string, string | undefined>) => {
      if (cancelled) return;
      setForm((f) => {
        const next = { ...f };
        for (const key of SUGGESTED_FIELDS) {
          if (!touched.has(key)) next[key] = dayKey(s[key]);
        }
        return next;
      });
    };
    const fallback = () =>
      apply(
        localSuggest(settings, selected?.species, activity, form.date, {
          pregnancyResult: form.pregnancyResult,
          repeatEveryDays: repeat,
          own: selected?.ownCycle,
        }),
      );
    if (animalsApi.isPending(form.animal)) {
      fallback();
    } else {
      scheduleApi
        .suggest({
          animal: form.animal,
          type: activity,
          date: form.date,
          pregnancyResult: form.pregnancyResult || undefined,
          repeatEveryDays: repeat,
        })
        .then(apply)
        .catch(fallback);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activity,
    form.animal,
    form.date,
    form.pregnancyResult,
    form.repeatEveryDays,
    settings,
    selected?.species,
  ]);

  function changeActivity(next: Activity) {
    setActivity(next);
    if (next !== "reminder") setLastRecord(next);
    setTouched(new Set());
    setErrors({});
    setNewborn(null);
    setForm((f) => ({ ...emptyForm(f.animal), date: f.date }));
  }

  function validate() {
    const e: Record<string, string> = {};
    if (activity !== "reminder" && !form.animal)
      e.animal = t("common.chooseAnimal");
    if (!form.date) e.date = "Choose a date";
    else if (activity !== "reminder" && form.date > todayKey())
      e.date = "Date cannot be in the future";
    if (activity === "pregnancy_check" && !form.pregnancyResult)
      e.pregnancyResult = "Choose the result";
    if (activity === "reminder" && !form.title.trim())
      e.title = "Give the reminder a title";
    if (activity === "milk" && !form.morning && !form.evening)
      e.morning = "Enter morning or evening litres";
    for (const key of SUGGESTED_FIELDS) {
      if (form[key] && form[key] < form.date)
        e[key] = "Must be on or after the record date";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    // Milk has no follow-ups, so it saves straight away.
    if (activity === "milk") {
      void save(new Set());
      return;
    }
    setRemindKeys(new Set(suggested.filter(([k]) => form[k]).map(([k]) => k)));
    setConfirmOpen(true);
  }

  function toggleRemind(key: SuggestedField) {
    setRemindKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function save(keys: Set<SuggestedField>) {
    setSaving(true);
    const num = (v: string) => (v === "" ? null : Number(v));
    try {
      let queued = false;
      let draft: NewbornDraft | undefined;
      if (activity === "milk") {
        const r = await milkApi.save({
          animal: form.animal,
          date: form.date,
          morning: form.morning === "" ? undefined : Number(form.morning),
          evening: form.evening === "" ? undefined : Number(form.evening),
        });
        queued = isQueued(r);
        if (!isQueued(r) && r.dropAlert) {
          toast(`Milk drop: ${r.dropAlert.percent}% below average`, "error");
        }
      } else if (activity === "reminder") {
        const r = await remindersApi.create({
          type: "custom",
          animal: form.animal || null,
          title: form.title.trim(),
          dueDate: form.date,
          notes: form.notes.trim(),
        });
        queued = isQueued(r);
      } else if (isHealth(activity)) {
        const r = await healthApi.create({
          animal: form.animal,
          type: activity,
          date: form.date,
          medicine: form.medicine.trim(),
          dose: form.dose.trim(),
          vet: form.vet.trim(),
          cost: num(form.cost),
          // No follow-up chosen: the record is saved without a reminder.
          repeatEveryDays: keys.has("nextDueDate")
            ? num(form.repeatEveryDays)
            : null,
          nextDueDate: keys.has("nextDueDate")
            ? form.nextDueDate || null
            : null,
          notes: form.notes.trim(),
          completesReminderId: completesReminderId || null,
        });
        queued = isQueued(r);
      } else {
        const r = await breedingApi.create({
          animal: form.animal,
          type: activity,
          date: form.date,
          method:
            activity === "insemination" ? (form.method as never) : undefined,
          sire: activity === "insemination" ? form.sire.trim() : undefined,
          pregnancyResult:
            activity === "pregnancy_check"
              ? (form.pregnancyResult as never)
              : undefined,
          offspringCount:
            activity === "birth" ? num(form.offspringCount) : undefined,
          nextHeatDate: keys.has("nextHeatDate")
            ? form.nextHeatDate || null
            : null,
          pregnancyCheckDate: keys.has("pregnancyCheckDate")
            ? form.pregnancyCheckDate || null
            : null,
          expectedBirthDate: keys.has("expectedBirthDate")
            ? form.expectedBirthDate || null
            : null,
          skipFollowUps: BREEDING_FOLLOW_UPS.filter((k) => !keys.has(k)),
          notes: form.notes.trim(),
        });
        queued = isQueued(r);
        if (!isQueued(r)) draft = r.newborn;
      }

      invalidate(
        "dashboard",
        "reminders",
        "animal",
        "animals",
        "health",
        "breeding",
        "milk",
      );
      if (queued) {
        toast(t("common.queued"), "info");
      } else {
        toast(
          activity === "milk"
            ? `${activityLabel(t, activity)} ✓`
            : activity === "reminder"
              ? t("quick.reminderSet")
              : keys.size
                ? t("quick.savedWith", { n: keys.size })
                : t("quick.savedNone"),
        );
      }
      setConfirmOpen(false);
      if (draft) {
        setNewborn(draft);
        return;
      }
      if (returnTo) {
        router.push(returnTo);
        return;
      }
      if (completesReminderId) {
        router.push("/reminders");
        return;
      }
      setTouched(new Set());
      setForm((f) => ({ ...emptyForm(f.animal), date: f.date }));
    } catch (error) {
      setConfirmOpen(false);
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      toast(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  const suggested: Array<[SuggestedField, MessageKey]> = isBreeding(activity)
    ? activity === "heat"
      ? [["nextHeatDate", "field.nextHeat"]]
      : activity === "insemination"
        ? [
            ["pregnancyCheckDate", "field.pregnancyCheck"],
            ["expectedBirthDate", "field.expectedBirth"],
          ]
        : activity === "pregnancy_check"
          ? form.pregnancyResult === "not_pregnant"
            ? [["nextHeatDate", "field.nextHeat"]]
            : form.pregnancyResult === "pregnant"
              ? [["expectedBirthDate", "field.expectedBirth"]]
              : []
          : []
    : isHealth(activity)
      ? [["nextDueDate", "field.nextDue"]]
      : [];

  const followUpOptions = suggested.filter(([k]) => form[k]);
  const animalText = selected
    ? `Tag ${selected.tag}${selected.name ? ` · ${selected.name}` : ""}`
    : t("remindersPage.farmTask");
  const recordDetails = [
    form.medicine.trim(),
    form.dose.trim(),
    activity === "insemination" && form.method
      ? methodLabel(t, form.method as never)
      : "",
    form.sire.trim() && activity === "insemination" ? form.sire.trim() : "",
    activity === "pregnancy_check" && form.pregnancyResult
      ? resultLabel(t, form.pregnancyResult as never)
      : "",
    activity === "birth" ? `× ${form.offspringCount || 0}` : "",
  ].filter(Boolean);

  return (
    <PageShell
      title={t("quick.title")}
      description={t("quick.subtitle")}
      compactMobile
      help="quickAdd"
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <Card className="max-sm:p-4">
          <div
            role="tablist"
            aria-label={t("quick.activity")}
            className="mb-2 grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1"
          >
            {(["record", "reminder"] as const).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() =>
                    m === mode
                      ? undefined
                      : changeActivity(
                          m === "reminder" ? "reminder" : lastRecord,
                        )
                  }
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold sm:text-sm ${
                    active
                      ? m === "reminder"
                        ? "bg-secondary text-white shadow-sm"
                        : "bg-paper text-ink shadow-sm"
                      : "text-ink/60 hover:text-ink"
                  }`}
                >
                  {m === "reminder" ? (
                    <BellIcon className="size-4 shrink-0" />
                  ) : (
                    <QuickAddIcon className="size-4 shrink-0" />
                  )}
                  {t(
                    m === "reminder"
                      ? "quick.modeReminder"
                      : "quick.modeRecord",
                  )}
                </button>
              );
            })}
          </div>
          <p className="mb-3.5 text-[0.7rem] leading-snug text-ink/60 sm:mb-4 sm:text-xs">
            {t(
              mode === "reminder"
                ? "quick.modeReminderHint"
                : "quick.modeRecordHint",
            )}
          </p>

          {mode === "record" ? (
            <>
              <div className="mb-2.5 flex items-center justify-between gap-3 sm:hidden">
                <h2 className="text-sm font-semibold text-primary">
                  {t("quick.activity")}
                </h2>
                <Link
                  href="/animals/new"
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-secondary px-2.5 text-xs font-semibold text-white hover:bg-secondary-strong"
                >
                  + {t("quick.newAnimal")}
                </Link>
              </div>
              <div
                role="radiogroup"
                aria-label={t("quick.activity")}
                className="mb-4 grid grid-cols-3 gap-1.5 sm:mb-5 sm:flex sm:flex-wrap sm:gap-2"
              >
                {RECORD_ACTIVITIES.map((a) => {
                  const active = activity === a;
                  return (
                    <button
                      key={a}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => changeActivity(a)}
                      className={`flex min-h-9 items-center justify-center rounded-xl px-1.5 py-1 text-center text-xs leading-tight font-semibold sm:min-h-0 sm:rounded-full sm:px-3 sm:py-1.5 sm:text-sm ${
                        active
                          ? "bg-primary text-white"
                          : "bg-surface text-ink hover:bg-neutral/10"
                      }`}
                    >
                      {activityLabel(t, a)}
                    </button>
                  );
                })}
                <Link
                  href="/animals/new"
                  className="hidden rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold text-white hover:bg-secondary-strong sm:inline-block"
                >
                  + {t("quick.newAnimal")}
                </Link>
              </div>
            </>
          ) : null}

          {newborn ? (
            <div className="mb-4 flex flex-col gap-2.5 rounded-2xl bg-secondary/15 p-3.5 sm:mb-5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-4">
              <p className="text-xs font-semibold text-ink sm:text-sm">
                {t("quick.savedNewborn")}
              </p>
              <div className="flex justify-end gap-2">
                <ButtonLink
                  size="sm"
                  href={`/animals/new?mother=${newborn.mother}&species=${newborn.species}&birthDate=${dayKey(newborn.birthDate)}&birthRecordId=${newborn.birthRecordId}`}
                >
                  {t("animals.newborn")}
                </ButtonLink>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setNewborn(null)}
                >
                  {t("common.close")}
                </Button>
              </div>
            </div>
          ) : null}

          {completesReminderId && mode === "record" ? (
            <p className="mb-4 rounded-xl bg-surface px-3 py-2 text-xs text-ink/75 sm:text-sm">
              {t("quick.completing", { title: activityLabel(t, activity) })}
            </p>
          ) : null}

          <form
            onSubmit={onSubmit}
            noValidate
            className="space-y-3.5 max-sm:[&_label]:mb-1 max-sm:[&_label]:text-xs sm:space-y-4"
          >
            <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
              <Field
                label={
                  activity === "reminder"
                    ? `${t("common.animal")}`
                    : t("common.animal")
                }
                htmlFor="animal"
                error={errors.animal}
                optional={activity === "reminder"}
              >
                <Select
                  id="animal"
                  value={form.animal}
                  onChange={(e) => set("animal", e.target.value)}
                  invalid={!!errors.animal}
                >
                  <option value="">
                    {activity === "reminder"
                      ? t("remindersPage.farmTask")
                      : t("common.chooseAnimal")}
                  </option>
                  {animals.map((a) => (
                    <option key={a.id} value={a.id}>
                      Tag {a.tag}
                      {a.name ? ` · ${a.name}` : ""} ·{" "}
                      {speciesLabel(t, a.species)}
                      {a.pending ? " (pending sync)" : ""}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label={
                  activity === "reminder"
                    ? t("field.dueDate")
                    : t("common.date")
                }
                htmlFor="date"
                error={errors.date}
              >
                <Input
                  id="date"
                  type="date"
                  value={form.date}
                  max={activity === "reminder" ? undefined : todayKey()}
                  min={activity === "reminder" ? todayKey() : undefined}
                  onChange={(e) => set("date", e.target.value)}
                  invalid={!!errors.date}
                />
              </Field>

              {activity === "milk" ? (
                <>
                  <Field
                    label={t("field.morning")}
                    htmlFor="morning"
                    error={errors.morning}
                  >
                    <Input
                      id="morning"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="200"
                      step="0.1"
                      value={form.morning}
                      onChange={(e) => set("morning", e.target.value)}
                    />
                  </Field>
                  <Field label={t("field.evening")} htmlFor="evening">
                    <Input
                      id="evening"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="200"
                      step="0.1"
                      value={form.evening}
                      onChange={(e) => set("evening", e.target.value)}
                    />
                  </Field>
                </>
              ) : null}

              {activity === "reminder" ? (
                <>
                  <Field
                    label={t("field.title")}
                    htmlFor="title"
                    error={errors.title}
                    className="sm:col-span-2"
                  >
                    <Input
                      id="title"
                      value={form.title}
                      onChange={(e) => set("title", e.target.value)}
                      maxLength={160}
                    />
                  </Field>
                </>
              ) : null}

              {isHealth(activity) ? (
                <>
                  <Field
                    label={t("field.medicine")}
                    htmlFor="medicine"
                    optional
                  >
                    <Input
                      id="medicine"
                      value={form.medicine}
                      onChange={(e) => set("medicine", e.target.value)}
                    />
                  </Field>
                  <Field label={t("field.dose")} htmlFor="dose" optional>
                    <Input
                      id="dose"
                      value={form.dose}
                      onChange={(e) => set("dose", e.target.value)}
                    />
                  </Field>
                  <Field label={t("field.vet")} htmlFor="vet" optional>
                    <Input
                      id="vet"
                      value={form.vet}
                      onChange={(e) => set("vet", e.target.value)}
                    />
                  </Field>
                  <Field label={t("field.cost")} htmlFor="cost" optional>
                    <Input
                      id="cost"
                      type="number"
                      min="0"
                      inputMode="decimal"
                      value={form.cost}
                      onChange={(e) => set("cost", e.target.value)}
                    />
                  </Field>
                  <Field
                    label={t("field.repeatEvery")}
                    htmlFor="repeat"
                    optional
                    hint="e.g. 90 for deworming every 3 months"
                  >
                    <Input
                      id="repeat"
                      type="number"
                      min="1"
                      max="3650"
                      inputMode="numeric"
                      value={form.repeatEveryDays}
                      onChange={(e) => set("repeatEveryDays", e.target.value)}
                    />
                  </Field>
                </>
              ) : null}

              {activity === "insemination" ? (
                <>
                  <Field label={t("field.method")} htmlFor="method" optional>
                    <Select
                      id="method"
                      value={form.method}
                      onChange={(e) => set("method", e.target.value)}
                    >
                      <option value="">—</option>
                      {INSEMINATION_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {methodLabel(t, m)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t("field.sire")} htmlFor="sire" optional>
                    <Input
                      id="sire"
                      value={form.sire}
                      onChange={(e) => set("sire", e.target.value)}
                    />
                  </Field>
                </>
              ) : null}

              {activity === "pregnancy_check" ? (
                <Field
                  label={t("field.result")}
                  htmlFor="result"
                  error={errors.pregnancyResult}
                >
                  <Select
                    id="result"
                    value={form.pregnancyResult}
                    onChange={(e) => set("pregnancyResult", e.target.value)}
                    invalid={!!errors.pregnancyResult}
                  >
                    <option value="">—</option>
                    {PREGNANCY_RESULTS.map((r) => (
                      <option key={r} value={r}>
                        {resultLabel(t, r)}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}

              {activity === "birth" ? (
                <Field label={t("field.offspringCount")} htmlFor="offspring">
                  <Input
                    id="offspring"
                    type="number"
                    min="0"
                    max="20"
                    inputMode="numeric"
                    value={form.offspringCount}
                    onChange={(e) => set("offspringCount", e.target.value)}
                  />
                </Field>
              ) : null}
            </div>

            {suggested.length ? (
              <fieldset className="rounded-2xl border border-secondary/40 bg-secondary/5 p-3 sm:p-4">
                <legend className="px-1 text-xs font-semibold text-ink sm:text-sm">
                  {t("quick.suggested")}
                </legend>
                <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                  {suggested.map(([key, label]) => (
                    <Field
                      key={key}
                      label={t(label)}
                      htmlFor={key}
                      error={errors[key]}
                      hint={t("quick.suggestedHint")}
                    >
                      <Input
                        id={key}
                        type="date"
                        min={form.date}
                        value={form[key]}
                        onChange={(e) => set(key, e.target.value)}
                        invalid={!!errors[key]}
                      />
                    </Field>
                  ))}
                </div>
              </fieldset>
            ) : null}

            <Field label={t("field.notes")} htmlFor="notes" optional>
              <TextArea
                id="notes"
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                maxLength={2000}
              />
            </Field>

            <div className="flex justify-end sm:justify-start">
              <Button
                type="submit"
                loading={saving}
                className="max-sm:h-10 max-sm:px-5"
              >
                {mode === "reminder"
                  ? t("confirm.setReminder")
                  : t("quick.save")}
              </Button>
            </div>
          </form>
        </Card>

        <Modal
          open={confirmOpen}
          onClose={() => (saving ? undefined : setConfirmOpen(false))}
          title={t(
            mode === "reminder"
              ? "confirm.titleReminder"
              : "confirm.titleRecord",
          )}
        >
          {mode === "record" ? (
            <>
              <section className="rounded-2xl bg-surface p-3">
                <p className={CONFIRM_LABEL}>
                  <QuickAddIcon className="size-3.5" />
                  {t("confirm.history")}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {activityLabel(t, activity)} · {formatDate(form.date, lang)}
                </p>
                <p className="mt-0.5 text-xs text-ink/70">
                  {[animalText, ...recordDetails].join(" · ")}
                </p>
              </section>
              {completesReminderId && mode === "record" ? (
                <p className="mt-2 text-xs text-ink/70">
                  {t("quick.completing", { title: activityLabel(t, activity) })}
                </p>
              ) : null}
              <section className="mt-3.5">
                <p className={CONFIRM_LABEL}>
                  <BellIcon className="size-3.5" />
                  {t("confirm.reminders")}
                </p>
                {followUpOptions.length ? (
                  <>
                    <ul className="mt-1.5 space-y-1.5">
                      {followUpOptions.map(([key, label]) => (
                        <li key={key}>
                          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-neutral/15 px-3 py-2.5">
                            <input
                              type="checkbox"
                              className="size-4 shrink-0 accent-[#13877c]"
                              checked={remindKeys.has(key)}
                              onChange={() => toggleRemind(key)}
                            />
                            <span className="min-w-0 flex-1 text-sm text-ink">
                              {t(label)}
                            </span>
                            <span className="shrink-0 text-xs font-semibold text-ink tabular-nums">
                              {formatDate(form[key], lang)}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1.5 text-[0.7rem] text-ink/55">
                      {t("confirm.remindersHint")}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-ink/60">
                    {t("confirm.noReminders")}
                  </p>
                )}
              </section>
            </>
          ) : (
            <>
              <section className="rounded-2xl bg-secondary/15 p-3">
                <p className={CONFIRM_LABEL}>
                  <BellIcon className="size-3.5" />
                  {t("confirm.alert")}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {form.title.trim()}
                </p>
                <p className="mt-0.5 text-xs text-ink/70">
                  {[formatDate(form.date, lang), animalText]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </section>
              <p className="mt-2.5 text-xs text-ink/65">
                {t("confirm.reminderOnly")}
              </p>
            </>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => setConfirmOpen(false)}
            >
              {t("confirm.back")}
            </Button>
            <Button
              type="button"
              size="sm"
              loading={saving}
              onClick={() => void save(remindKeys)}
            >
              {mode === "reminder"
                ? t("confirm.setReminder")
                : remindKeys.size
                  ? t("confirm.saveWith", { n: remindKeys.size })
                  : t("quick.save")}
            </Button>
          </div>
        </Modal>

        <Card className={`h-fit max-sm:p-4 ${selected ? "" : "max-xl:hidden"}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink sm:text-base">
              {selected ? `Tag ${selected.tag}` : t("common.animal")}
            </h2>
            {selected && !animalsApi.isPending(selected.id) ? (
              <Link
                href={`/animals/${selected.id}`}
                className="shrink-0 text-xs font-semibold text-secondary sm:hidden"
              >
                {t("common.view")} →
              </Link>
            ) : null}
          </div>
          {selected ? (
            <>
              <p className="mt-1 text-xs text-ink/70 sm:text-sm">
                {selected.name ? `${selected.name} · ` : ""}
                {speciesLabel(t, selected.species)}
                {selected.breed ? ` · ${selected.breed}` : ""}
              </p>
              {settings ? (
                <dl className="mt-3 space-y-1.5 text-xs sm:mt-4 sm:text-sm">
                  {(
                    [
                      ["settingsPage.heatCycle", "heat", "heatCycleDays"],
                      [
                        "settingsPage.pregCheck",
                        "pregnancyCheck",
                        "pregnancyCheckDays",
                      ],
                      ["settingsPage.gestation", "gestation", "gestationDays"],
                    ] as const
                  ).map(([label, key, rule]) => {
                    const own = selected.ownCycle?.[key];
                    const days =
                      settings.speciesRules[selected.species]?.[rule];
                    return (
                      <RuleRow
                        key={key}
                        label={t(label)}
                        value={
                          own?.value
                            ? spanText(t, own)
                            : days
                              ? spanText(t, { value: days, unit: "days" })
                              : undefined
                        }
                      />
                    );
                  })}
                </dl>
              ) : null}
              {!animalsApi.isPending(selected.id) ? (
                <Link
                  href={`/animals/${selected.id}`}
                  className="mt-4 hidden text-sm font-semibold text-secondary sm:inline-block"
                >
                  {t("common.view")} →
                </Link>
              ) : null}
            </>
          ) : (
            <p className="mt-1 text-sm text-ink/60">
              {t("common.chooseAnimal")}
            </p>
          )}
        </Card>
      </div>
    </PageShell>
  );
}

const BREEDING_FOLLOW_UPS = [
  "nextHeatDate",
  "pregnancyCheckDate",
  "expectedBirthDate",
] as const;
const CONFIRM_LABEL =
  "flex items-center gap-1.5 text-[0.7rem] font-semibold tracking-wide text-ink/55 uppercase";

function RuleRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink/60">{label}</dt>
      <dd className="font-medium text-ink tabular-nums">{value ?? "—"}</dd>
    </div>
  );
}
