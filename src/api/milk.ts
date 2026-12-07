import { mutate, request } from "./client";
import type { MilkInput, MilkRecord, MilkStats, Paged } from "@/types/api";

export type MilkFilters = { animal?: string; date?: string; from?: string; to?: string; page?: number; limit?: number };

export type MilkSaveResult = { record: MilkRecord; dropAlert: MilkRecord["dropAlert"] };

export const milkApi = {
  list: (filters: MilkFilters = {}) => request<Paged<MilkRecord>>("/milk", { query: filters }),
  stats: (params: { from?: string; to?: string; animal?: string } = {}) =>
    request<MilkStats>("/milk/stats", { query: params }),
  save: (input: MilkInput) =>
    mutate<MilkSaveResult>("/milk", "POST", input, { label: `Milk · ${input.date}`, kind: "milk" }),
  saveDay: (date: string, entries: Array<{ animal: string; morning?: number; evening?: number }>) =>
    mutate<{ results: MilkSaveResult[] }>(
      "/milk/bulk",
      "POST",
      { date, entries },
      { label: `Milk for ${entries.length} animal(s) · ${date}`, kind: "milk" },
    ),
  remove: (id: string) => request<void>(`/milk/${id}`, { method: "DELETE" }),
};
