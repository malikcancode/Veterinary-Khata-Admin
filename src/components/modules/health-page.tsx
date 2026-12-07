"use client";

import Link from "next/link";
import { useState } from "react";
import { errorMessage, healthApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, refOf } from "@/lib/format";
import { healthLabel } from "@/lib/labels";
import {
  HEALTH_TYPES,
  type AnimalRef,
  type HealthRecord,
  type HealthType,
} from "@/types/api";
import {
  CheckupIcon,
  DewormIcon,
  PlusIcon,
  TrashIcon,
  VaccineIcon,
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

const typeIcons: Record<HealthType, typeof VaccineIcon> = {
  vaccination: VaccineIcon,
  treatment: CheckupIcon,
  checkup: CheckupIcon,
  deworming: DewormIcon,
};

export function HealthPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [type, setType] = useState<HealthType | "">("");
  const [limit, setLimit] = useState(PAGE);
  const [toDelete, setToDelete] = useState<HealthRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const summary = useQuery(["health", "summary"], () => healthApi.summary());
  const list = useQuery(["health", "list", type, limit], () =>
    healthApi.list({ type, limit }),
  );
  const s = summary.data;

  async function onDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await healthApi.remove(toDelete.id);
      invalidate("health", "reminders", "dashboard", "animal");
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
      help="health"
      title={t("healthPage.title")}
      description={t("healthPage.subtitle")}
      action={
        <ButtonLink href="/quick-add?activity=vaccination" size="sm">
          <PlusIcon className="size-4" />
          {t("healthPage.log")}
        </ButtonLink>
      }
    >
      <StatStrip
        items={[
          {
            label: t("healthPage.openFollowUps"),
            value: s?.openFollowUps ?? "–",
            alert: Boolean(s?.openFollowUps),
          },
          {
            label: t("healthPage.loggedThisMonth"),
            value: s?.loggedThisMonth ?? "–",
          },
          {
            label: t("healthPage.costThisMonth"),
            value: s ? `Rs ${s.costThisMonth.toLocaleString()}` : "–",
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
            ...HEALTH_TYPES.map((h) => ({
              value: h,
              label: healthLabel(t, h),
              count: s?.byType[h],
            })),
          ]}
        />
      </div>

      <Section
        title={t("healthPage.records")}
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
                href="/quick-add?activity=vaccination"
                size="sm"
                variant="outline"
              >
                {t("healthPage.log")}
              </ButtonLink>
            }
          >
            {t("healthPage.empty")}
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-neutral/10">
              {list.data.items.map((record) => (
                <HealthRow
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

function HealthRow({
  record,
  onDelete,
}: {
  record: HealthRecord;
  onDelete: () => void;
}) {
  const { t, lang } = useI18n();
  const animal = refOf<AnimalRef>(record.animal);
  const Icon = typeIcons[record.type] ?? CheckupIcon;
  const details = [
    record.dose,
    record.vet,
    record.cost ? `Rs ${record.cost.toLocaleString()}` : "",
  ].filter(Boolean);

  return (
    <li className="flex items-start gap-3 py-3">
      <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-ink">
        <Icon className="size-[1.1rem]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-5 font-semibold text-ink">
          {healthLabel(t, record.type)}
          {record.medicine ? (
            <span className="font-normal text-ink/70">
              {" "}
              · {record.medicine}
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
        {record.notes ? (
          <p className="mt-1 line-clamp-2 text-xs text-ink/75">
            {record.notes}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {record.nextDueDate ? (
          <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[0.7rem] font-semibold whitespace-nowrap text-ink">
            {t("healthPage.next", {
              date: formatDate(record.nextDueDate, lang, {
                day: "numeric",
                month: "short",
              }),
            })}
          </span>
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
