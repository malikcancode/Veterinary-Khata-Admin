"use client";

import { useState, type ReactNode } from "react";
import { errorMessage, exportsApi, type ExportEntity } from "@/api";
import {
  AnimalsIcon,
  BreedingIcon,
  ExportIcon,
  HealthIcon,
  MilkIcon,
  RemindersIcon,
} from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/en";

const EXPORTS: Array<{
  entity: ExportEntity;
  title: MessageKey;
  hint: MessageKey;
  icon: ReactNode;
  dated: boolean;
}> = [
  {
    entity: "animals",
    title: "nav.animals",
    hint: "exp.animals",
    icon: <AnimalsIcon className="size-5" />,
    dated: false,
  },
  {
    entity: "health",
    title: "nav.health",
    hint: "exp.health",
    icon: <HealthIcon className="size-5" />,
    dated: true,
  },
  {
    entity: "breeding",
    title: "nav.breeding",
    hint: "exp.breeding",
    icon: <BreedingIcon className="size-5" />,
    dated: true,
  },
  {
    entity: "milk",
    title: "nav.milk",
    hint: "exp.milk",
    icon: <MilkIcon className="size-5" />,
    dated: true,
  },
  {
    entity: "reminders",
    title: "nav.reminders",
    hint: "exp.reminders",
    icon: <RemindersIcon className="size-5" />,
    dated: true,
  },
];

export function ExportPage() {
  const { t } = useI18n();
  return (
    <PageShell quiet title={t("exp.title")} description={t("exp.subtitle")}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {EXPORTS.map((x) => (
          <ExportCard key={x.entity} {...x} />
        ))}
      </div>
    </PageShell>
  );
}

function ExportCard({
  entity,
  title,
  hint,
  icon,
  dated,
}: (typeof EXPORTS)[number]) {
  const { t } = useI18n();
  const toast = useToast();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      await exportsApi.download(entity, {
        from: from || undefined,
        to: to || undefined,
      });
      toast(t("exp.downloaded", { name: `${t(title)}.csv` }));
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="surface-card flex flex-col rounded-[1.25rem] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-mint-soft text-secondary">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-primary sm:text-[0.95rem]">
            {t(title)}
            <span className="ms-1.5 text-xs font-normal text-ink/45">.csv</span>
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-ink/60">{t(hint)}</p>
        </div>
      </div>

      <div className="mt-4 flex-1">
        {dated ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-xs text-ink/70">
                {t("rep.from")}
                <Input
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(e) => setFrom(e.target.value)}
                  className="h-10"
                />
              </label>
              <label className="grid gap-1 text-xs text-ink/70">
                {t("rep.to")}
                <Input
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(e) => setTo(e.target.value)}
                  className="h-10"
                />
              </label>
            </div>
            <p className="mt-1.5 text-[0.7rem] text-ink/50">
              {t("exp.allDates")}
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-surface px-3 py-2.5 text-xs text-ink/60">
            {t("exp.noRange")}
          </p>
        )}
      </div>

      <div className="mt-4 flex justify-end">
        <Button size="sm" loading={busy} onClick={() => void download()}>
          <ExportIcon className="size-4" />
          {t("common.download")}
        </Button>
      </div>
    </section>
  );
}
