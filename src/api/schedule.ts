import { request } from "./client";
import type { ScheduleSuggestion } from "@/types/api";

export const scheduleApi = {
  suggest: (params: {
    animal: string;
    type: string;
    date: string;
    pregnancyResult?: string;
    repeatEveryDays?: number;
  }) => request<ScheduleSuggestion>("/schedule/suggest", { query: params }),
};
