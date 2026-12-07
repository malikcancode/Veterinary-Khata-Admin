import { mutate, request } from "./client";
import type { BreedingInput, BreedingRecord, BreedingType, NewbornDraft, Paged } from "@/types/api";

export type BreedingFilters = { animal?: string; type?: BreedingType | ""; from?: string; to?: string; page?: number; limit?: number };

export type BreedingSummary = {
  expectedHeats: number;
  checksDue: number;
  expectedBirths: number;
  birthsThisYear: number;
};

export const breedingApi = {
  list: (filters: BreedingFilters = {}) => request<Paged<BreedingRecord>>("/breeding", { query: filters }),
  summary: () => request<BreedingSummary>("/breeding/summary"),
  create: (input: BreedingInput) =>
    mutate<{ record: BreedingRecord; newborn?: NewbornDraft }>("/breeding", "POST", input, {
      label: `Breeding · ${input.type.replace("_", " ")}`,
      kind: "breeding",
      createsTempId: input.type === "birth",
    }),
  update: (id: string, input: Partial<BreedingInput>) =>
    request<{ record: BreedingRecord }>(`/breeding/${id}`, { method: "PATCH", body: input }),
  remove: (id: string) => request<void>(`/breeding/${id}`, { method: "DELETE" }),
};
