"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { diffDaysKey, dayKey, formatDate, refOf, todayKey } from "@/lib/format";
import { reminderTypeLabel, spanText } from "@/lib/labels";
import type { AnimalRef, Reminder } from "@/types/api";
import {
  BellIcon,
  BreedingIcon,
  CheckupIcon,
  DewormIcon,
  DoneIcon,
  HeatIcon,
  MilkIcon,
  PregnancyIcon,
  RemindersIcon,
  VaccineIcon,
} from "@/components/icons";

export const typeIcons = {
  heat: HeatIcon,
  pregnancy_check: PregnancyIcon,
  birth: BreedingIcon,
  vaccination: VaccineIcon,
  treatment: CheckupIcon,
  checkup: CheckupIcon,
  deworming: DewormIcon,
  milk_check: MilkIcon,
  custom: RemindersIcon,
} as const;

export type ReminderState =
  | "upcoming"
  | "today"
  | "expired"
  | "done"
  | "cancelled";

/**
 * A reminder rings on its due date and expires once that date has passed.
 * Nothing needs ticking off; expired reminders stay in history.
 */
export function reminderState(r: Reminder, today = todayKey()): ReminderState {
  if (r.status === "cancelled") return "cancelled";
  if (r.status === "done") return "done";
  const diff = diffDaysKey(dayKey(r.dueDate), today);
  if (r.status !== "pending" || diff < 0) return "expired";
  return diff === 0 ? "today" : "upcoming";
}

const STATE_STYLE: Record<ReminderState, string> = {
  today: "bg-secondary text-white",
  upcoming: "bg-ok-soft text-ok",
  expired: "bg-neutral/10 text-ink/60",
  done: "bg-mint-soft text-secondary",
  cancelled: "bg-danger-soft text-danger",
};

export function StateBadge({
  state,
  className = "",
}: {
  state: ReminderState;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold sm:text-xs ${STATE_STYLE[state]} ${className}`}
    >
      {state === "today" ? <BellIcon className="size-3" /> : null}
      {state === "done" ? <DoneIcon className="size-3" /> : null}
      {t(`reminderState.${state}`)}
    </span>
  );
}

/** "Today", "Tomorrow", "in 3 days · 8 Dec" or the plain date. */
export function dueText(
  t: ReturnType<typeof useI18n>["t"],
  lang: "en" | "ur",
  due: string,
  today = todayKey(),
) {
  const diff = diffDaysKey(dayKey(due), today);
  if (diff === 0) return t("common.today");
  if (diff === 1) return t("common.tomorrow");
  if (diff > 1 && diff <= 7)
    return `${t("remindersPage.inDays", { n: diff })} · ${formatDate(due, lang, { day: "numeric", month: "short" })}`;
  return formatDate(due, lang);
}

/** One reminder row: what, which animal, when, and its state. */
export function TaskItem({
  reminder,
  today,
  showAnimal = true,
  stacked = false,
  as: Tag = "li",
  trailing,
}: {
  reminder: Reminder;
  today?: string;
  /** Kept for callers; rows no longer carry actions. */
  compact?: boolean;
  showAnimal?: boolean;
  /** Slightly roomier layout used on cards. */
  stacked?: boolean;
  as?: "li" | "div";
  /** Optional control after the state badge, e.g. a row menu. */
  trailing?: ReactNode;
}) {
  const { t, lang } = useI18n();
  const animal = refOf<AnimalRef>(reminder.animal);
  const Icon = typeIcons[reminder.type] ?? RemindersIcon;
  const state = reminderState(reminder, today);
  const ringing = state === "today";

  return (
    <Tag
      className={`flex min-w-0 items-start gap-3 rounded-2xl border p-3 sm:items-center sm:px-4 ${
        ringing ? "border-secondary/50 bg-secondary/5" : "border-neutral/15"
      }`}
    >
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full ${
          stacked ? "size-9 sm:size-10" : "size-10"
        } ${ringing ? "bg-secondary text-white" : state === "upcoming" ? "bg-primary text-white" : "bg-surface text-ink/50"}`}
      >
        <Icon className="size-[1.1rem] sm:size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm leading-5 font-semibold text-ink sm:truncate sm:text-base">
          {reminder.title || reminderTypeLabel(t, reminder.type)}
        </p>
        <p className="mt-0.5 truncate text-xs text-ink/65 sm:text-sm">
          {showAnimal ? (
            <>
              {animal ? (
                <Link
                  href={`/animals/${animal.id}`}
                  className="hover:underline"
                >
                  {animal.name ? `${animal.name} · ` : ""}Tag {animal.tag}
                </Link>
              ) : (
                t("remindersPage.farmTask")
              )}
              {" · "}
            </>
          ) : null}
          {dueText(t, lang, reminder.dueDate, today)}
        </p>
        <p className="mt-0.5 text-[0.65rem] text-ink/50 sm:text-xs">
          {reminder.sourceType === "cycle" && reminder.repeatSpan
            ? t("reminderSource.cycle", {
                span: spanText(t, reminder.repeatSpan),
              })
            : t(
                reminder.sourceType === "manual"
                  ? "reminderSource.manual"
                  : "reminderSource.auto",
              )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <StateBadge state={state} />
        {trailing}
      </div>
    </Tag>
  );
}
