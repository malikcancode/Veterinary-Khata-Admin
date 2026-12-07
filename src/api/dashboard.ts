import { request } from "./client";
import type { Dashboard } from "@/types/api";

export const dashboardApi = {
  get: () => request<Dashboard>("/dashboard"),
};
