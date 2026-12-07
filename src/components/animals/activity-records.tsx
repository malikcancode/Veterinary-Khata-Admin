"use client";

import Link from "next/link";
import { useState } from "react";
import { breedingApi, errorMessage, healthApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate } from "@/lib/format";
import {
  breedingLabel,
  healthLabel,
  methodLabel,
  resultLabel,
} from "@/lib/labels";
import {
  HEALTH_TYPES,
  type BreedingRecord,
  type BreedingType,
  type HealthRecord,
  type HealthType,
} from "@/types/api";
import {
  AnimalsIcon,
  BreedingIcon,
  CheckupIcon,
  DewormIcon,
  HealthIcon,
  HeatIcon,
  PlusIcon,
  PregnancyIcon,
  TrashIcon,
  VaccineIcon,
} from "@/components/icons";
import {
  ConfirmDialog,
  ErrorState,
  SkeletonRows,
} from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { FilterChips, Section } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";

type ActivityType = HealthType | BreedingType;
export type ActivitySummary = Partial<
  Record<ActivityType, { last: string; count: number }>
>;

const ICONS: Record<ActivityType, typeof VaccineIcon> = {
  vaccination: VaccineIcon,
  checkup: CheckupIcon,
  treatment: HealthIcon,
  deworming: DewormIcon,
  heat: HeatIcon,
  insemination: BreedingIcon,
  pregnancy_check: PregnancyIcon,
  birth: AnimalsIcon,
};

const HEALTH_ORDER: HealthType[] = [
  "vaccination",
  "checkup",
  "treatment",
  "deworming",
];
const BREEDING_ORDER: BreedingType[] = [
  "heat",
  "insemination",
  "pregnancy_check",
  "birth",
];

/** Link to Quick add for one activity, coming back to this animal afterwards. */
const recordHref = (animalId: string, type: ActivityType) =>
  `/quick-add?animal=${animalId}&activity=${type}&return=${encodeURIComponent(`/animals/${animalId}`)}`;

/* ---------------------------------------------------------------- tiles */

/** Tap-to-record tiles showing when each activity was last done. */
export function ActivityTiles({
  animalId,
  female,
  activity,
  className = "",
}: {
  animalId: string;
  female: boolean;
  activity: ActivitySummary;
  className?: string;
}) {
  const { t, lang } = useI18n();
  const label = (type: ActivityType) =>
    (HEALTH_TYPES as readonly string[]).includes(type)
      ? healthLabel(t, type as HealthType)
      : type === "heat"
        ? t("records.heatObserved")
        : breedingLabel(t, type as BreedingType);

  const tile = (type: ActivityType) => {
    const Icon = ICONS[type];
    const info = activity[type];
    return (
      <Link
        key={type}
        href={recordHref(animalId, type)}
        className="group flex items-start gap-2.5 rounded-xl border border-neutral/10 p-2.5 transition-colors hover:border-secondary/50 hover:bg-secondary/5 sm:p-3"
      >
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary/15 text-ink">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-1">
            <span className="truncate text-xs font-semibold text-ink sm:text-sm">
              {label(type)}
            </span>
            <PlusIcon className="size-3.5 shrink-0 text-ink/30 group-hover:text-secondary" />
          </span>
          <span className="mt-0.5 block truncate text-[0.7rem] text-ink/60">
            {info
              ? t("records.lastOn", {
                  date: formatDate(info.last, lang, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }),
                })
              : t("records.never")}
          </span>
          {info ? (
            <span className="block text-[0.65rem] text-ink/45">
              {t("records.times", { n: info.count })}
            </span>
          ) : null}
        </span>
      </Link>
    );
  };

  return (
    <Section
      title={t("records.title")}
      description={t("records.hint")}
      className={className}
    >
      <p className="mb-2 text-[0.7rem] font-semibold tracking-wide text-ink/45 uppercase">
        {t("nav.health")}
      </p>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {HEALTH_ORDER.map(tile)}
      </div>
      {female ? (
        <>
          <p className="mt-4 mb-2 text-[0.7rem] font-semibold tracking-wide text-ink/45 uppercase">
            {t("nav.breeding")}
          </p>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {BREEDING_ORDER.map(tile)}
          </div>
        </>
      ) : null}
    </Section>
  );
}

/* -------------------------------------------------------------- history */

const PAGE_SIZE = 10;

type Kind = "health" | "breeding";
type AnyRecord = HealthRecord | BreedingRecord;

/** Paginated, filterable history of one animal's health or breeding records. */
export function RecordHistory({
  kind,
  animalId,
  className = "",
}: {
  kind: Kind;
  animalId: string;
  className?: string;
}) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [type, setType] = useState<string>("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<AnyRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, error, loading, refetch } = useQuery(
    [kind, "animal-history", animalId, type, page],
    (): Promise<{ items: AnyRecord[]; total: number }> =>
      kind === "health"
        ? healthApi.list({
            animal: animalId,
            type: type as HealthType | "",
            page,
            limit: PAGE_SIZE,
          })
        : breedingApi.list({
            animal: animalId,
            type: type as BreedingType | "",
            page,
            limit: PAGE_SIZE,
          }),
  );
  const items = (data?.items ?? []) as AnyRecord[];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const types = kind === "health" ? HEALTH_ORDER : BREEDING_ORDER;
  const typeLabel = (v: string) =>
    kind === "health"
      ? healthLabel(t, v as HealthType)
      : v === "heat"
        ? t("records.heatObserved")
        : breedingLabel(t, v as BreedingType);

  async function onDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await (kind === "health"
        ? healthApi.remove(toDelete.id)
        : breedingApi.remove(toDelete.id));
      invalidate(kind, "animal", "reminders", "dashboard");
      toast(t("common.deleted"));
      setToDelete(null);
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
      icon={
        kind === "health" ? (
          <HealthIcon className="size-4" />
        ) : (
          <BreedingIcon className="size-4" />
        )
      }
      title={
        kind === "health"
          ? t("records.healthHistory")
          : t("records.breedingHistory")
      }
      action={
        total ? (
          <span className="text-xs font-medium text-ink/55">{total}</span>
        ) : null
      }
      bodyClassName="pt-2"
    >
      <div className="mb-2">
        <FilterChips<string>
          label={t("field.type")}
          value={type}
          onChange={(v) => {
            setType(v);
            setPage(1);
          }}
          options={[
            { value: "", label: t("common.all") },
            ...types.map((v) => ({ value: v, label: typeLabel(v) })),
          ]}
        />
      </div>

      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : null}
      {loading && !data ? (
        <SkeletonRows rows={3} />
      ) : !items.length ? (
        <p className="rounded-xl bg-surface px-3 py-6 text-center text-xs text-ink/60 sm:text-sm">
          {kind === "health" ? t("detail.noHealth") : t("detail.noBreeding")}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-neutral/10">
            {items.map((rec) => {
              const Icon = ICONS[rec.type as ActivityType] ?? HealthIcon;
              const { details, followUps } = describe(kind, rec, t, lang);
              return (
                <li key={rec.id} className="flex items-start gap-3 py-2.5">
                  <div className="w-[4.5rem] shrink-0 sm:w-24">
                    <p className="text-xs font-semibold text-ink sm:text-sm">
                      {formatDate(rec.date, lang, {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    <p className="text-[0.65rem] text-ink/50 sm:text-xs">
                      {formatDate(rec.date, lang, { year: "numeric" })} ·{" "}
                      {formatDate(rec.date, lang, { weekday: "short" })}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink sm:text-sm">
                      <Icon className="size-3.5 shrink-0 text-ink/50" />
                      <span className="truncate">{typeLabel(rec.type)}</span>
                    </p>
                    {details ? (
                      <p className="mt-0.5 text-[0.7rem] text-ink/65 sm:text-xs">
                        {details}
                      </p>
                    ) : null}
                    {followUps.length ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {followUps.map((f) => (
                          <span
                            key={f}
                            className="rounded-full bg-secondary/15 px-2 py-0.5 text-[0.65rem] font-medium text-ink"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {rec.notes ? (
                      <p className="mt-1 line-clamp-2 text-[0.7rem] text-ink/60">
                        {rec.notes}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setToDelete(rec)}
                    aria-label={`${t("common.delete")} · ${typeLabel(rec.type)} · ${formatDate(rec.date, lang)}`}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink/35 hover:bg-danger-soft hover:text-danger"
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </li>
              );
            })}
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
            ? t("records.deleteConfirm", {
                type: typeLabel(toDelete.type),
                date: formatDate(toDelete.date, lang),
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

function describe(
  kind: Kind,
  rec: AnyRecord,
  t: ReturnType<typeof useI18n>["t"],
  lang: "en" | "ur",
): { details: string; followUps: string[] } {
  const short = (d?: string | null) =>
    formatDate(d, lang, { day: "numeric", month: "short" });
  if (kind === "health") {
    const h = rec as HealthRecord;
    return {
      details: [
        h.medicine,
        h.dose,
        h.vet,
        h.cost ? `Rs ${h.cost.toLocaleString()}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      followUps: h.nextDueDate
        ? [t("healthPage.next", { date: short(h.nextDueDate) })]
        : [],
    };
  }
  const b = rec as BreedingRecord;
  return {
    details: [
      b.pregnancyResult ? resultLabel(t, b.pregnancyResult) : "",
      b.method ? methodLabel(t, b.method) : "",
      b.sire,
      b.type === "birth" && b.offspringCount ? `${b.offspringCount} born` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    followUps: [
      b.nextHeatDate ? `${t("field.nextHeat")}: ${short(b.nextHeatDate)}` : "",
      b.pregnancyCheckDate
        ? `${t("field.pregnancyCheck")}: ${short(b.pregnancyCheckDate)}`
        : "",
      b.expectedBirthDate
        ? `${t("field.expectedBirth")}: ${short(b.expectedBirthDate)}`
        : "",
    ].filter(Boolean),
  };
}
