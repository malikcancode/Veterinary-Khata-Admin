"use client";

import Link from "next/link";
import { useState } from "react";
import { breedingApi, errorMessage } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { dayKey, formatDate, refOf } from "@/lib/format";
import { breedingLabel, methodLabel, resultLabel } from "@/lib/labels";
import {
  BREEDING_TYPES,
  type AnimalRef,
  type BreedingRecord,
  type BreedingType,
} from "@/types/api";
import {
  AnimalsIcon,
  BreedingIcon,
  HeatIcon,
  PlusIcon,
  PregnancyIcon,
  TrashIcon,
} from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { Button, ButtonLink } from "@/components/ui/button";
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SkeletonRows,
} from "@/components/ui/feedback";
import { FilterChips, Section, StatStrip } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";

const PAGE = 50;

const typeIcons: Record<BreedingType, typeof HeatIcon> = {
  heat: HeatIcon,
  insemination: BreedingIcon,
  pregnancy_check: PregnancyIcon,
  birth: AnimalsIcon,
};

export function BreedingPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [type, setType] = useState<BreedingType | "">("");
  const [limit, setLimit] = useState(PAGE);
  const [toDelete, setToDelete] = useState<BreedingRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const summary = useQuery(["breeding", "summary"], () =>
    breedingApi.summary(),
  );
  const list = useQuery(["breeding", "list", type, limit], () =>
    breedingApi.list({ type, limit }),
  );
  const s = summary.data;

  async function onDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await breedingApi.remove(toDelete.id);
      invalidate("breeding", "reminders", "dashboard", "animal");
      toast(t("common.deleted"));
      setToDelete(null);
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageShell
      quiet
      help="breeding"
      title={t("breedingPage.title")}
      description={t("breedingPage.subtitle")}
      action={
        <ButtonLink href="/quick-add?activity=heat" size="sm">
          <PlusIcon className="size-4" />
          {t("breedingPage.log")}
        </ButtonLink>
      }
    >
      <StatStrip
        items={[
          {
            label: t("breedingPage.expectedHeats"),
            value: s?.expectedHeats ?? "–",
          },
          {
            label: t("breedingPage.checksDue"),
            value: s?.checksDue ?? "–",
            alert: Boolean(s?.checksDue),
          },
          {
            label: t("breedingPage.expectedBirths"),
            value: s?.expectedBirths ?? "–",
          },
          {
            label: t("breedingPage.birthsThisYear"),
            value: s?.birthsThisYear ?? "–",
          },
        ]}
      />

      <div className="mt-4 mb-3">
        <FilterChips
          label={t("field.type")}
          value={type}
          onChange={(v) => {
            setType(v);
            setLimit(PAGE);
          }}
          options={[
            { value: "" as const, label: t("common.all") },
            ...BREEDING_TYPES.map((b) => ({
              value: b,
              label: breedingLabel(t, b),
            })),
          ]}
        />
      </div>

      <Section
        title={t("breedingPage.timeline")}
        action={
          list.data?.total ? (
            <span className="text-xs font-medium text-ink/55">
              {list.data.total}
            </span>
          ) : null
        }
        bodyClassName="pt-1"
      >
        {list.error && !list.data ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : null}
        {list.loading && !list.data ? (
          <SkeletonRows rows={5} />
        ) : !list.data?.items.length ? (
          <EmptyState
            action={
              <ButtonLink
                href="/quick-add?activity=heat"
                size="sm"
                variant="outline"
              >
                {t("breedingPage.log")}
              </ButtonLink>
            }
          >
            {t("breedingPage.empty")}
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-neutral/10">
              {list.data.items.map((record) => (
                <BreedingRow
                  key={record.id}
                  record={record}
                  onDelete={() => setToDelete(record)}
                />
              ))}
            </ul>
            {list.data.total > list.data.items.length ? (
              <div className="mt-3 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  loading={list.refreshing}
                  onClick={() => setLimit((l) => l + PAGE)}
                >
                  {t("common.loadMore", {
                    n: list.data.total - list.data.items.length,
                  })}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </Section>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t("common.delete")}
        message={t("common.deleteConfirm")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        busy={deleting}
        onConfirm={() => void onDelete()}
        onClose={() => setToDelete(null)}
      />
    </PageShell>
  );
}

function BreedingRow({
  record,
  onDelete,
}: {
  record: BreedingRecord;
  onDelete: () => void;
}) {
  const { t, lang } = useI18n();
  const animal = refOf<AnimalRef>(record.animal);
  const Icon = typeIcons[record.type] ?? BreedingIcon;
  const born = record.offspring?.length ?? 0;
  const canAddNewborn =
    record.type === "birth" && animal && born < (record.offspringCount ?? 1);
  const short = (d: string | null | undefined) =>
    formatDate(d, lang, { day: "numeric", month: "short" });
  const followUps: Array<[string, string]> = [
    record.nextHeatDate
      ? [t("field.nextHeat"), short(record.nextHeatDate)]
      : null,
    record.pregnancyCheckDate
      ? [t("field.pregnancyCheck"), short(record.pregnancyCheckDate)]
      : null,
    record.expectedBirthDate
      ? [t("field.expectedBirth"), short(record.expectedBirthDate)]
      : null,
  ].filter((x): x is [string, string] => Boolean(x));
  const details = [
    record.method ? methodLabel(t, record.method) : "",
    record.sire,
    record.type === "birth" && record.offspringCount
      ? `${record.offspringCount} born`
      : "",
  ].filter(Boolean);

  return (
    <li className="flex items-start gap-3 py-3">
      <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-ink">
        <Icon className="size-[1.1rem]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-5 font-semibold text-ink">
          {breedingLabel(t, record.type)}
          {record.pregnancyResult ? (
            <span
              className={
                record.pregnancyResult === "pregnant"
                  ? "text-ok"
                  : "text-ink/70"
              }
            >
              {" · "}
              {resultLabel(t, record.pregnancyResult)}
            </span>
          ) : null}
        </p>
        <p className="mt-0.5 text-xs text-ink/65">
          {animal ? (
            <Link
              href={`/animals/${animal.id}`}
              className="font-medium text-ink hover:underline"
            >
              Tag {animal.tag}
              {animal.name ? ` · ${animal.name}` : ""}
            </Link>
          ) : null}
          {animal ? " · " : ""}
          {formatDate(record.date, lang)}
        </p>
        {details.length ? (
          <p className="mt-0.5 text-xs text-ink/55">{details.join(" · ")}</p>
        ) : null}
        {followUps.length ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {followUps.map(([label, date]) => (
              <span
                key={label}
                className="rounded-full bg-surface px-2 py-0.5 text-[0.7rem] text-ink/75"
              >
                {label}: <span className="font-semibold text-ink">{date}</span>
              </span>
            ))}
          </div>
        ) : null}
        {record.type === "birth" && born > 0 ? (
          <p className="mt-1.5 flex flex-wrap gap-2 text-xs">
            {record.offspring!.map((o) => {
              const child = refOf<AnimalRef>(o);
              return child ? (
                <Link
                  key={child.id}
                  href={`/animals/${child.id}`}
                  className="font-semibold text-secondary hover:underline"
                >
                  Tag {child.tag}
                </Link>
              ) : null;
            })}
          </p>
        ) : null}
        {record.notes ? (
          <p className="mt-1 line-clamp-2 text-xs text-ink/75">
            {record.notes}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {canAddNewborn ? (
          <Link
            href={`/animals/new?mother=${animal.id}&species=${animal.species ?? ""}&birthDate=${dayKey(record.date)}&birthRecordId=${record.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-secondary px-2.5 text-xs font-semibold text-white hover:bg-secondary-strong"
          >
            <PlusIcon className="size-3.5" />
            {t("breedingPage.addNewborn")}
          </Link>
        ) : null}
        <button
          type="button"
          onClick={onDelete}
          aria-label={t("common.delete")}
          className="inline-flex size-8 items-center justify-center rounded-lg text-ink/40 hover:bg-danger-soft hover:text-danger"
        >
          <TrashIcon className="size-4" />
        </button>
      </div>
    </li>
  );
}
