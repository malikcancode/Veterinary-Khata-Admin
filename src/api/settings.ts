import { request } from "./client";
import type { SettingsInput, SettingsResponse } from "@/types/api";

export const settingsApi = {
  get: () => request<SettingsResponse>("/settings"),
  update: (input: SettingsInput) => request<SettingsResponse>("/settings", { method: "PATCH", body: input }),
};
