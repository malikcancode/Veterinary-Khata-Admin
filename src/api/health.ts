import { mutate, request } from "./client";
import type { HealthInput, HealthRecord, HealthType, Paged } from "@/types/api";

export type HealthFilters = { animal?: string; type?: HealthType | ""; from?: string; to?: string; page?: number; limit?: number };

export type HealthSummary = {
  openFollowUps: number;
  loggedThisMonth: number;
  costThisMonth: number;
  byType: Partial<Record<HealthType, number>>;
};

export const healthApi = {
  list: (filters: HealthFilters = {}) => request<Paged<HealthRecord>>("/health", { query: filters }),
  summary: () => request<HealthSummary>("/health/summary"),
  create: (input: HealthInput) =>
    mutate<{ record: HealthRecord }>("/health", "POST", input, {
      label: `Health · ${input.type}`,
      kind: "health",
    }),
  update: (id: string, input: Partial<HealthInput>) =>
    request<{ record: HealthRecord }>(`/health/${id}`, { method: "PATCH", body: input }),
  remove: (id: string) => request<void>(`/health/${id}`, { method: "DELETE" }),
};
