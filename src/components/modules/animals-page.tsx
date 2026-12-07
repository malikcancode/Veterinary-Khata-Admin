"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { animalsApi } from "@/api";
import { useDebounced } from "@/hooks/use-debounced";
import { useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { ageFrom } from "@/lib/format";
import { genderLabel, speciesLabel, statusLabel } from "@/lib/labels";
import {
  ANIMAL_STATUSES,
  SPECIES,
  type AnimalStatus,
  type Species,
} from "@/types/api";
import {
  AnimalsIcon,
  ArrowOutIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { ButtonLink } from "@/components/ui/button";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  SkeletonRows,
} from "@/components/ui/feedback";
import { Select, inputClass } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";

const PAGE_SIZE = 10;

export function AnimalsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const species = (params.get("species") ?? "") as Species | "";
  const status = (params.get("status") ?? "active") as
    AnimalStatus | "" | "all";
  const q = useDebounced(query.trim(), 200);
  const page = Math.max(1, Number(params.get("page")) || 1);

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    // Any filter change starts again from the first page.
    if (key !== "page") next.delete("page");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  function goToPage(p: number) {
    setParam("page", p > 1 ? String(p) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q !== current) setParam("q", q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filters = {
    q,
    species,
    status: status === "all" ? "" : status,
  } as const;
  const { data, error, loading, refetch } = useQuery(
    ["animals", filters, page],
    () => animalsApi.list({ ...filters, page, limit: PAGE_SIZE }),
  );
  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Past the end (e.g. after deleting the last animal on a page): step back.
  const pastEnd = Boolean(data) && page > pageCount;
  useEffect(() => {
    if (pastEnd) setParam("page", pageCount > 1 ? String(pageCount) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pastEnd, pageCount]);

  return (
    <PageShell
      title={t("animals.title")}
      description={t("animals.subtitle")}
      compactMobile
      help="animals"
      action={
        <ButtonLink
          href="/animals/new"
          size="sm"
          className="sm:h-11 sm:px-4 sm:text-sm"
        >
          <PlusIcon className="size-4 sm:size-5" />
          {t("animals.add")}
        </ButtonLink>
      }
    >
      <Card className="mb-3 max-sm:p-3 sm:mb-4">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-col sm:gap-3 lg:flex-row lg:items-center">
          <label className="relative col-span-2 flex-1">
            <span className="sr-only">{t("animals.searchPlaceholder")}</span>
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("animals.searchPlaceholder")}
              inputMode="search"
              className={`${inputClass} ps-10 max-sm:h-10`}
            />
          </label>
          <Select
            aria-label={t("field.species")}
            value={species}
            onChange={(e) => setParam("species", e.target.value)}
            className="max-sm:h-10 max-sm:text-xs lg:w-48"
          >
            <option value="">{t("animals.allSpecies")}</option>
            {SPECIES.map((s) => (
              <option key={s} value={s}>
                {speciesLabel(t, s)}
              </option>
            ))}
          </Select>
          <Select
            aria-label={t("field.status")}
            value={status}
            onChange={(e) =>
              setParam(
                "status",
                e.target.value === "active" ? "" : e.target.value,
              )
            }
            className="max-sm:h-10 max-sm:text-xs lg:w-44"
          >
            <option value="all">{t("animals.allStatus")}</option>
            {ANIMAL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(t, s)}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : null}

      <div className="mb-2 flex items-center gap-2 text-xs text-ink/65 sm:mb-3 sm:text-sm">
        <AnimalsIcon className="size-4" />
        {t("animals.count", { n: data?.total ?? 0 })}
      </div>

      {loading && !data ? (
        <SkeletonRows rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          action={
            !q && !species ? (
              <ButtonLink href="/animals/new" size="sm">
                {t("animals.add")}
              </ButtonLink>
            ) : null
          }
        >
          {q || species ? t("animals.emptyFiltered") : t("animals.empty")}
        </EmptyState>
      ) : (
        <ul className="grid gap-2.5 sm:gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((animal) => {
            const age = ageFrom(animal.birthDate);
            const badge = animal.pending ? (
              <Badge tone="accent">{t("animals.pending")}</Badge>
            ) : (
              <Badge tone={animal.status === "active" ? "dark" : "muted"}>
                {statusLabel(t, animal.status)}
              </Badge>
            );
            const body = (
              <>
                <div className="flex items-center gap-3 sm:items-start">
                  {animal.photoUrl ? (
                    <img
                      src={animal.photoUrl}
                      alt=""
                      className="size-12 shrink-0 rounded-xl object-cover sm:size-14"
                      loading="lazy"
                    />
                  ) : (
                    <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface text-ink/50 sm:size-14">
                      <AnimalsIcon className="size-5 sm:size-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.65rem] font-semibold tracking-wide text-secondary uppercase sm:text-xs">
                      Tag {animal.tag}
                    </p>
                    <h2 className="truncate text-base leading-snug font-semibold text-ink sm:mt-0.5 sm:text-lg">
                      {animal.name || "—"}
                    </h2>
                    <p className="truncate text-xs text-ink/65 sm:mt-0.5 sm:text-sm">
                      {speciesLabel(t, animal.species)}
                      {animal.breed ? ` · ${animal.breed}` : ""} ·{" "}
                      {genderLabel(t, animal.gender)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 sm:hidden">
                    {badge}
                    {age ? (
                      <span className="text-[0.7rem] text-ink/60">{age}</span>
                    ) : null}
                  </div>
                  {!animal.pending ? (
                    <span className="hidden size-8 items-center justify-center rounded-full bg-surface text-primary group-hover:bg-secondary group-hover:text-white sm:inline-flex rtl:-scale-x-100">
                      <ArrowOutIcon className="size-4" />
                    </span>
                  ) : null}
                </div>
                <div className="mt-4 hidden items-center justify-between text-sm sm:flex">
                  {badge}
                  <span className="text-ink/60">{age}</span>
                </div>
              </>
            );
            return (
              <li key={animal.id}>
                {animal.pending ? (
                  <div className="block rounded-2xl border border-dashed border-secondary bg-paper p-3.5 sm:rounded-[1.35rem] sm:p-5">
                    {body}
                  </div>
                ) : (
                  <Link
                    href={`/animals/${animal.id}`}
                    className="group block rounded-2xl bg-paper p-3.5 shadow-[0_8px_24px_rgba(11,43,46,0.06)] transition hover:-translate-y-0.5 sm:rounded-[1.35rem] sm:p-5"
                  >
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {data && pageCount > 1 ? (
        <Pagination
          page={page}
          pageCount={pageCount}
          from={(page - 1) * PAGE_SIZE + 1}
          to={Math.min(total, (page - 1) * PAGE_SIZE + rows.length)}
          total={total}
          onChange={goToPage}
        />
      ) : null}
    </PageShell>
  );
}
