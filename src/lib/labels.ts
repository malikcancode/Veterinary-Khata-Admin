import type { MessageKey } from "@/lib/i18n/en";

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

const k = (s: string) => s as MessageKey;

export const speciesLabel = (t: T, s: string) => t(k(`species.${s}`));
export const genderLabel = (t: T, g: string) => t(k(`gender.${g}`));
export const statusLabel = (t: T, s: string) => t(k(`status.${s}`));
export const healthLabel = (t: T, s: string) => t(k(`health.${s}`));
export const breedingLabel = (t: T, s: string) => t(k(`breeding.${s}`));
export const resultLabel = (t: T, s: string) => t(k(`result.${s}`));
export const methodLabel = (t: T, s: string) => t(k(`method.${s}`));
/** "21 days", "1 month", "9 months". */
export const spanText = (t: T, s: { value: number; unit: string }) =>
  s.unit === "months"
    ? s.value === 1
      ? t("cycle.oneMonth")
      : t("cycle.nMonths", { n: s.value })
    : s.value === 1
      ? t("cycle.oneDay")
      : t("cycle.nDays", { n: s.value });
export const reminderTypeLabel = (t: T, s: string) => t(k(`reminder.${s}`));
