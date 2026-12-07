"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { animalsApi } from "@/api";
import { useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { dayKey } from "@/lib/format";
import { SPECIES, type Species } from "@/types/api";
import { PageShell } from "@/components/layout/page-shell";
import { ErrorState, LoadingBlock } from "@/components/ui/feedback";
import { AnimalForm } from "./animal-form";

/** /animals/new — also used for newborns (?mother=&species=&birthDate=&birthRecordId=). */
export function NewAnimalView() {
  const { t } = useI18n();
  const params = useSearchParams();
  const species = params.get("species");
  const isNewborn = Boolean(params.get("birthRecordId"));
  return (
    <PageShell
      title={isNewborn ? t("animals.newborn") : t("animals.new")}
      description={t("animals.subtitle")}
      compactMobile
      help="animalForm"
      action={
        <Link
          href="/animals"
          className="text-xs font-semibold text-secondary sm:text-sm"
        >
          ← {t("nav.animals")}
        </Link>
      }
    >
      <AnimalForm
        defaults={{
          species:
            species && (SPECIES as readonly string[]).includes(species)
              ? (species as Species)
              : "",
          mother: params.get("mother") ?? "",
          birthDate: dayKey(params.get("birthDate")),
          birthRecordId: params.get("birthRecordId") ?? undefined,
        }}
      />
    </PageShell>
  );
}

export function EditAnimalView({ id }: { id: string }) {
  const { t } = useI18n();
  const { data, error, refetch } = useQuery(["animal", "edit", id], () =>
    animalsApi.get(id),
  );
  return (
    <PageShell
      title={t("animals.edit")}
      description={data ? `Tag ${data.animal.tag}` : ""}
      compactMobile
      help="animalForm"
      action={
        <Link
          href={`/animals/${id}`}
          className="text-xs font-semibold text-secondary sm:text-sm"
        >
          ← {t("common.back")}
        </Link>
      }
    >
      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data ? (
        <AnimalForm animal={data.animal} />
      ) : (
        <LoadingBlock />
      )}
    </PageShell>
  );
}
