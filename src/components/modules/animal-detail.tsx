"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, animalsApi, errorMessage } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { ageFrom, dayKey, formatDate, formatNumber, refOf } from "@/lib/format";
import { genderLabel, spanText, speciesLabel, statusLabel } from "@/lib/labels";
import type { AnimalRef, MilkDayPoint } from "@/types/api";
import { MilkChart } from "@/components/charts/milk-chart";
import {
  StateBadge,
  TaskItem,
  reminderState,
} from "@/components/reminders/task-item";
import {
  AnimalsIcon,
  BellIcon,
  ChevronIcon,
  EditIcon,
  MilkIcon,
  QuickAddIcon,
  TrashIcon,
} from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import {
  Badge,
  Card,
  ConfirmDialog,
  ErrorState,
  LoadingBlock,
} from "@/components/ui/feedback";
import {
  HelpButton,
  HelpPanel,
  useHelpToggle,
} from "@/components/ui/page-help";
import { MilkHistory } from "@/components/animals/milk-history";
import {
  ActivityTiles,
  RecordHistory,
} from "@/components/animals/activity-records";
import { useToast } from "@/components/ui/toast";

export function AnimalDetail({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data, error, loading, refetch } = useQuery(["animal", id], () =>
    animalsApi.overview(id),
  );
  const help = useHelpToggle();

  if (loading && !data) return <LoadingBlock className="flex-1" />;
  if (
    error &&
    !data &&
    error instanceof ApiError &&
    (error.status === 404 || error.status === 400)
  ) {
    // Deleted animal, or an old / mistyped link: nothing to retry.
    return (
      <main className="flex flex-1 flex-col gap-4 bg-surface px-4 py-5 sm:px-8 sm:py-7">
        <Link
          href="/animals"
          className="text-xs font-semibold text-secondary sm:text-sm"
        >
          ← {t("nav.animals")}
        </Link>
        <Card className="max-sm:p-4">
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-surface text-ink/40">
              <AnimalsIcon className="size-7" />
            </span>
            <h1 className="text-base font-semibold text-ink sm:text-lg">
              {t("animals.notFound")}
            </h1>
            <p className="max-w-[40ch] text-xs text-ink/65 sm:text-sm">
              {t("animals.notFoundHint")}
            </p>
            <ButtonLink href="/animals" size="sm" className="mt-1">
              {t("nav.animals")}
            </ButtonLink>
          </div>
        </Card>
      </main>
    );
  }
  if (error && !data) {
    return (
      <main className="flex flex-1 flex-col gap-4 bg-surface px-4 py-5 sm:px-8 sm:py-7">
        <Link
          href="/animals"
          className="text-xs font-semibold text-secondary sm:text-sm"
        >
          ← {t("nav.animals")}
        </Link>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </main>
    );
  }
  if (!data) return null;

  const { animal, offspring, breeding, milk, reminders, milkTracking } = data;
  const mother = refOf<AnimalRef>(animal.mother as AnimalRef | string | null);
  // Active = rings today or later; the rest has expired and is kept as history.
  const pending = reminders.filter((r) =>
    ["today", "upcoming"].includes(reminderState(r)),
  );
  const history = reminders.filter((r) => !pending.includes(r)).slice(0, 10);
  const milkSeries: MilkDayPoint[] = milk.map((m) => ({
    date: dayKey(m.date),
    morning: m.morning,
    evening: m.evening,
    total: m.total,
  }));
  const milkAvg = milk.length
    ? milk.reduce((s, m) => s + m.total, 0) / milk.length
    : 0;

  async function onDelete() {
    setDeleting(true);
    try {
      await animalsApi.remove(id);
      invalidate(
        "animals",
        "dashboard",
        "reminders",
        "milk",
        "health",
        "breeding",
      );
      toast(`Tag ${animal.tag} deleted`);
      router.replace("/animals");
    } catch (err) {
      toast(errorMessage(err), "error");
      setDeleting(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col bg-surface px-4 py-5 sm:px-8 sm:py-9">
      {/* Top bar: back on the left, edit / delete on the right end */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <Link
          href="/animals"
          className="inline-flex h-9 items-center gap-1 rounded-xl bg-paper ps-2 pe-3 text-xs font-semibold text-ink shadow-[0_2px_8px_rgba(11,43,46,0.06)] hover:bg-neutral/5 sm:text-sm"
        >
          <ChevronIcon className="size-4 rotate-180 rtl:rotate-0" />
          {t("nav.animals")}
        </Link>
        <div className="flex items-center gap-1.5">
          <Link
            href={`/animals/${animal.id}/edit`}
            aria-label={t("common.edit")}
            className="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl bg-paper px-2.5 text-sm font-semibold text-ink shadow-[0_2px_8px_rgba(11,43,46,0.06)] hover:bg-neutral/5"
          >
            <EditIcon className="size-4" />
            <span className="hidden sm:inline">{t("common.edit")}</span>
          </Link>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={t("common.delete")}
            className="inline-flex size-9 items-center justify-center rounded-xl bg-paper text-danger shadow-[0_2px_8px_rgba(11,43,46,0.06)] hover:bg-danger-soft"
          >
            <TrashIcon className="size-4" />
          </button>
        </div>
      </div>

      {/* Profile header card */}
      <section className="mb-4 rounded-2xl bg-paper p-4 shadow-[0_4px_18px_rgba(11,43,46,0.05)] sm:mb-5 sm:p-5">
        <div className="flex items-center gap-3 sm:gap-4">
          {animal.photoUrl ? (
            <img
              src={animal.photoUrl}
              alt={animal.name || `Tag ${animal.tag}`}
              className="size-16 shrink-0 rounded-xl object-cover sm:size-20"
            />
          ) : (
            <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-xl bg-surface text-ink/40 sm:size-20">
              <AnimalsIcon className="size-7 sm:size-8" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[0.7rem] font-semibold tracking-wide text-secondary uppercase sm:text-xs">
                Tag {animal.tag}
              </span>
              <Badge tone={animal.status === "active" ? "dark" : "muted"}>
                {statusLabel(t, animal.status)}
              </Badge>
            </div>
            <div className="mt-0.5 flex min-w-0 items-center gap-1">
              <h1 className="truncate text-lg leading-tight font-semibold text-primary sm:text-2xl">
                {animal.name || `Tag ${animal.tag}`}
              </h1>
              <HelpButton open={help.open} onClick={help.toggle} />
            </div>
            <p className="mt-0.5 text-xs leading-5 text-ink/65 sm:text-sm">
              {[
                speciesLabel(t, animal.species),
                animal.breed,
                genderLabel(t, animal.gender),
                animal.birthDate ? ageFrom(animal.birthDate) : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 border-t border-neutral/10 pt-3 sm:mt-4">
          {milkTracking ? (
            <ButtonLink
              href={`/milk?animal=${animal.id}`}
              size="sm"
              variant="outline"
            >
              <MilkIcon className="size-4" />
              {t("detail.logMilk")}
            </ButtonLink>
          ) : null}
          <ButtonLink href={`/quick-add?animal=${animal.id}`} size="sm">
            <QuickAddIcon className="size-4" />
            {t("detail.logActivity")}
          </ButtonLink>
        </div>
      </section>

      {help.open ? (
        <HelpPanel topic="animalDetail" onClose={help.close} className="mb-4" />
      ) : null}

      <ActivityTiles
        animalId={animal.id}

        female={animal.gender === "female"}

        activity={data.activity ?? {}}

        className="mb-3 sm:mb-4"
      />

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <Card className="max-sm:p-4">
          <h2 className={H2}>{t("detail.profile")}</h2>
          <dl className="mt-3 space-y-2.5 text-xs sm:mt-4 sm:space-y-3 sm:text-sm">
            <Row label={t("field.birthDate")}>
              {animal.birthDate ? formatDate(animal.birthDate, lang) : "—"}
            </Row>
            <Row label={t("field.mother")}>
              {mother ? (
                <Link
                  href={`/animals/${mother.id}`}
                  className="font-semibold text-secondary hover:underline"
                >
                  Tag {mother.tag}
                  {mother.name ? ` · ${mother.name}` : ""}
                </Link>
              ) : (
                animal.motherTag || "—"
              )}
            </Row>
            <Row label={t("detail.offspring")}>
              {offspring.length ? (
                <span className="flex flex-wrap justify-end gap-1.5">
                  {offspring.map((o) => (
                    <Link
                      key={o.id}
                      href={`/animals/${o.id}`}
                      className="font-semibold text-secondary hover:underline"
                    >
                      Tag {o.tag}
                    </Link>
                  ))}
                </span>
              ) : (
                "—"
              )}
            </Row>
            {animal.status !== "active" && animal.statusDate ? (
              <Row label={statusLabel(t, animal.status)}>
                {formatDate(animal.statusDate, lang)}
              </Row>
            ) : null}
            {(
              [
                ["settingsPage.heatCycle", animal.ownCycle?.heat],
                ["settingsPage.pregCheck", animal.ownCycle?.pregnancyCheck],
                ["settingsPage.gestation", animal.ownCycle?.gestation],
              ] as const
            )
              .filter(([, span]) => span?.value)
              .map(([label, span]) => (
                <Row key={label} label={t(label)}>
                  {spanText(t, span!)}
                  <span className="ms-1.5 rounded-full bg-mint-soft px-1.5 py-0.5 text-[0.65rem] font-semibold text-secondary">
                    {t("cycle.own")}
                  </span>
                </Row>
              ))}
            {(animal.customCycles ?? []).map((c, i) => (
              <Row key={c.id ?? i} label={c.name}>
                {spanText(t, c)}
              </Row>
            ))}
            <Row label={t("field.notes")}>
              <span className="whitespace-pre-line">{animal.notes || "—"}</span>
            </Row>
          </dl>
        </Card>

        <Card className="max-sm:p-4">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className={H2}>{t("detail.milkChart")}</h2>
            {milk.length ? (
              <span className="shrink-0 text-xs text-ink/65 sm:text-sm">
                {formatNumber(milkAvg)} L {t("milkPage.avg")}
              </span>
            ) : null}
          </div>
          {milkTracking || milk.length ? (
            <MilkChart
              data={milkSeries}
              lang={lang}
              height={170}
              emptyLabel={t("detail.noMilk")}
            />
          ) : (
            <p className="py-6 text-center text-xs text-ink/55 sm:py-8 sm:text-sm">
              {t("detail.noMilk")}
            </p>
          )}
        </Card>

        {milkTracking || milk.length ? (
          <MilkHistory animalId={animal.id} className="lg:col-span-2" />
        ) : null}

        <Card className="max-sm:p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className={`${H2} flex items-center gap-2`}>
              {t("detail.reminders")}
              {pending.length ? (
                <span className="rounded-full bg-surface px-2 text-xs font-semibold text-ink/70">
                  {pending.length}
                </span>
              ) : null}
            </h2>
            <ButtonLink
              href={`/quick-add?animal=${animal.id}&activity=reminder&return=${encodeURIComponent(`/animals/${animal.id}`)}`}
              size="sm"
              variant="outline"
            >
              <BellIcon className="size-4" />
              {t("detail.setReminder")}
            </ButtonLink>
          </div>
          {pending.length === 0 ? (
            <p className={EMPTY}>{t("detail.noReminders")}</p>
          ) : (
            <ul className="grid gap-2 md:grid-cols-2">
              {pending.map((r) => (
                <TaskItem key={r.id} reminder={r} showAnimal={false} stacked />
              ))}
            </ul>
          )}
          {history.length ? (
            <details className="mt-4">
              <summary className="cursor-pointer text-xs font-semibold text-ink/70 sm:text-sm">
                {t("remindersPage.history")} ({history.length})
              </summary>
              <ul className="mt-2 divide-y divide-neutral/10 text-xs sm:text-sm">
                {history.map((r) => (
                  <li
                    key={r.id}
                    className="flex justify-between gap-3 py-1.5 text-ink/70"
                  >
                    <span className="min-w-0 truncate">{r.title}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {formatDate(r.dueDate, lang)}
                      <StateBadge state={reminderState(r)} />
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </Card>

        <RecordHistory kind="health" animalId={animal.id} />
        {animal.gender === "female" || breeding.length ? (
          <RecordHistory kind="breeding" animalId={animal.id} />
        ) : null}
      </div>

      <ConfirmDialog
        open={confirming}
        title={`${t("common.delete")} · Tag ${animal.tag}`}
        message={t("animals.deleteConfirm")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        busy={deleting}
        onConfirm={() => void onDelete()}
        onClose={() => setConfirming(false)}
      />
    </main>
  );
}

const H2 = "text-base font-semibold text-ink sm:text-lg";
const EMPTY = "text-xs text-ink/60 sm:text-sm";

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-ink/60">{label}</dt>
      <dd className="text-end font-medium text-ink">{children}</dd>
    </div>
  );
}
