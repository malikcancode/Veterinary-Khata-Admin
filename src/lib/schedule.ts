import type { CycleSpan, FarmSettings, OwnCycle, Species } from "@/types/api";
import { addDaysKey, addSpanKey } from "./format";

/**
 * Offline fallback for suggested follow-up dates, mirroring the API rules
 * with the farm's cached species settings. Online, the API is the source of truth.
 */
export function localSuggest(
  settings: FarmSettings | undefined,
  species: Species | undefined,
  type: string,
  date: string,
  opts: {
    pregnancyResult?: string;
    repeatEveryDays?: number;
    /** The animal's own cycle lengths, used before the species rule. */
    own?: OwnCycle | null;
  } = {},
): Record<string, string> {
  if (!date) return {};
  const base = (species && settings?.speciesRules?.[species]) || {
    heatCycleDays: 21,
    pregnancyCheckDays: 45,
    gestationDays: 283,
  };
  const span = (own: CycleSpan | null | undefined, days: number): CycleSpan =>
    own?.value ? own : { value: days, unit: "days" };
  const heat = span(opts.own?.heat, base.heatCycleDays);
  const check = span(opts.own?.pregnancyCheck, base.pregnancyCheckDays);
  const gestation = span(opts.own?.gestation, base.gestationDays);
  switch (type) {
    case "heat":
      return { nextHeatDate: addSpanKey(date, heat) };
    case "insemination":
      return {
        pregnancyCheckDate: addSpanKey(date, check),
        expectedBirthDate: addSpanKey(date, gestation),
      };
    case "pregnancy_check":
      return opts.pregnancyResult === "not_pregnant"
        ? { nextHeatDate: addSpanKey(date, heat) }
        : {};
    default:
      return opts.repeatEveryDays
        ? { nextDueDate: addDaysKey(date, opts.repeatEveryDays) }
        : {};
  }
}
