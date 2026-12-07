import { mutate, request } from "./client";
import type {
  Reminder,
  ReminderInput,
  ReminderStatus,
  ReminderType,
  ReminderWindow,
} from "@/types/api";

export type ReminderFilters = {
  status?: ReminderStatus | "all";
  window?: ReminderWindow;
  type?: ReminderType | "";
  animal?: string;
  from?: string;
  to?: string;
  limit?: number;
  /** active: due today or later; history: expired or cancelled. */
  view?: "active" | "history";
  page?: number;
};

export const remindersApi = {
  list: (filters: ReminderFilters = {}) =>
    request<{ items: Reminder[]; today: string; total?: number }>(
      "/reminders",
      { query: filters },
    ),
  create: (input: ReminderInput) =>
    mutate<{ reminder: Reminder }>("/reminders", "POST", input, {
      label: `Reminder · ${input.title || input.type}`,
      kind: "reminder",
    }),
  update: (id: string, input: Partial<ReminderInput>) =>
    request<{ reminder: Reminder }>(`/reminders/${id}`, {
      method: "PATCH",
      body: input,
    }),
  complete: (id: string) =>
    mutate<{ reminder: Reminder; next: Reminder | null }>(
      `/reminders/${id}/complete`,
      "POST",
      undefined,
      {
        label: "Mark task done",
        kind: "reminder",
      },
    ),
  reopen: (id: string) =>
    request<{ reminder: Reminder }>(`/reminders/${id}/reopen`, {
      method: "POST",
    }),
  cancel: (id: string) =>
    request<{ reminder: Reminder }>(`/reminders/${id}/cancel`, {
      method: "POST",
    }),
  remove: (id: string) =>
    request<void>(`/reminders/${id}`, { method: "DELETE" }),
};
