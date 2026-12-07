import { request } from "./client";
import { downloadCsv } from "./exports";
import type { MilkDayPoint } from "@/types/api";

export type ReportAnimal = {
  id: string;
  tag: string;
  name: string;
  species: string;
};
export type ReportRange = { from: string; to: string; days: number };
export type TypeTotals = Record<string, { count: number; cost: number }>;
export type ReportRules = {
  repeatBreederInseminations: number;
  openDays: number;
  dueSoonDays: number;
  vaccinationGapDays: number;
  dewormingGapDays: number;
};
export type BreedingCounts = {
  heat: number;
  insemination: number;
  pregnant: number;
  notPregnant: number;
  births: number;
  offspring: number;
};

export type PeriodReport = {
  range: ReportRange;
  milk: {
    total: number;
    morning: number;
    evening: number;
    recordedDays: number;
    avgPerDay: number;
    prevTotal: number;
    series: MilkDayPoint[];
    perAnimal: Array<{
      animal: ReportAnimal | null;
      total: number;
      morning: number;
      evening: number;
      days: number;
      avg: number;
      drops: number;
    }>;
  };
  health: {
    count: number;
    cost: number;
    byType: TypeTotals;
    records: Array<{
      id: string;
      date: string;
      type: string;
      title: string;
      medicine: string;
      vet: string;
      cost: number | null;
      animal: ReportAnimal | null;
    }>;
  };
  breeding: {
    counts: BreedingCounts;
    records: Array<{
      id: string;
      date: string;
      type: string;
      pregnancyResult: string | null;
      offspringCount: number | null;
      expectedBirthDate: string | null;
      animal: ReportAnimal | null;
    }>;
  };
  herd: { active: number; added: number; sold: number; deceased: number };
  reminders: Array<{
    id: string;
    dueDate: string;
    type: string;
    title: string;
    status: string;
    animal: ReportAnimal | null;
  }>;
};

export type AnimalsReport = {
  range: ReportRange;
  totals: {
    animals: number;
    milk: number;
    healthCost: number;
    pregnant: number;
  };
  rows: Array<{
    animal: ReportAnimal;
    gender: string;
    status: string;
    milkTotal: number;
    milkDays: number;
    milkAvg: number;
    milkDrops: number;
    healthCount: number;
    healthCost: number;
    lastHealth: string | null;
    breeding: "open" | "inseminated" | "pregnant" | null;
    expectedBirth: string | null;
    lastBreeding: { type: string; date: string } | null;
  }>;
};

export type BreedingReport = {
  range: ReportRange;
  rules: ReportRules;
  counts: BreedingCounts;
  conceptionRate: number | null;
  dueSoon: number;
  pregnant: Array<{
    animal: ReportAnimal | null;
    expectedBirth: string | null;
    daysToBirth: number | null;
  }>;
  awaitingCheck: Array<{
    animal: ReportAnimal | null;
    inseminatedOn: string | null;
    checkDate: string | null;
  }>;
  repeatBreeders: Array<{
    animal: ReportAnimal | null;
    failedInseminations: number;
    lastDate: string | null;
  }>;
  open: Array<{
    animal: ReportAnimal | null;
    lastEvent: { type: string; date: string } | null;
    daysOpen: number | null;
  }>;
  births: Array<{
    animal: ReportAnimal | null;
    date: string;
    offspring: number | null;
  }>;
};

export type MedicalReport = {
  range: ReportRange;
  rules: ReportRules;
  count: number;
  cost: number;
  treatedAnimals: number;
  byType: TypeTotals;
  byAnimal: Array<{ animal: ReportAnimal | null; count: number; cost: number }>;
  medicines: Array<{ name: string; count: number; cost: number }>;
  vets: Array<{ name: string; count: number }>;
  noVaccination: Array<{
    animal: ReportAnimal | null;
    last: string | null;
    days: number | null;
  }>;
  noDeworming: Array<{
    animal: ReportAnimal | null;
    last: string | null;
    days: number | null;
  }>;
  records: Array<{
    id: string;
    date: string;
    type: string;
    title: string;
    medicine: string;
    dose: string;
    vet: string;
    cost: number | null;
    nextDueDate: string | null;
    animal: ReportAnimal | null;
  }>;
};

export type ReportKind = "period" | "animals" | "breeding" | "medical";
export type ReportQuery = { from: string; to: string; species?: string };

export const reportsApi = {
  period: (q: ReportQuery, signal?: AbortSignal) =>
    request<PeriodReport>("/reports/period", { query: q, signal }),
  animals: (q: ReportQuery, signal?: AbortSignal) =>
    request<AnimalsReport>("/reports/animals", { query: q, signal }),
  breeding: (q: ReportQuery, signal?: AbortSignal) =>
    request<BreedingReport>("/reports/breeding", { query: q, signal }),
  medical: (q: ReportQuery, signal?: AbortSignal) =>
    request<MedicalReport>("/reports/medical", { query: q, signal }),
  /** The same report as a CSV file. */
  csv: (kind: ReportKind, q: ReportQuery) =>
    downloadCsv(
      `/reports/${kind}`,
      { ...q, format: "csv" },
      `${kind}-report.csv`,
    ),
};
