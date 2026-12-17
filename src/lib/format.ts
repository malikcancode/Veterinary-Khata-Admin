/** Calendar-date helpers. API dates are UTC-midnight ISO strings. */

export function dayKey(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : "";
}

/** Today's date in the device's local zone, as YYYY-MM-DD. */
export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDaysKey(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Adds calendar months, clamping to the month's last day. */
export function addMonthsKey(key: string, months: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + months;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last)))
    .toISOString()
    .slice(0, 10);
}

export function addSpanKey(
  key: string,
  span: { value: number; unit: "days" | "months" },
): string {
  return span.unit === "months"
    ? addMonthsKey(key, span.value)
    : addDaysKey(key, span.value);
}

export function diffDaysKey(a: string, b: string): number {
  return Math.round(
    (Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000,
  );
}

export function formatDate(
  iso: string | null | undefined,
  lang: "en" | "ur" = "en",
  opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
): string {
  if (!iso) return "—";
  const key = dayKey(iso);
  const d = new Date(`${key}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(lang === "ur" ? "ur-PK" : "en-GB", {
    ...opts,
    timeZone: "UTC",
  }).format(d);
}

export function formatShortDate(
  iso: string | null | undefined,
  lang: "en" | "ur" = "en",
) {
  return formatDate(iso, lang, { day: "numeric", month: "short" });
}

export function formatNumber(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return Number.isInteger(n) ? String(n) : n.toFixed(digits);
}

export function ageFrom(
  birthIso: string | null | undefined,
  today = todayKey(),
): string {
  if (!birthIso) return "";
  const days = diffDaysKey(today, dayKey(birthIso));
  if (days < 0) return "";
  if (days < 60) return `${days}d`;
  const months = Math.floor(days / 30.44);
  if (months < 24) return `${months}mo`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem ? `${years}y ${rem}mo` : `${years}y`;
}

export function refOf<T extends { id: string }>(
  value: string | T | null | undefined,
): T | null {
  return value && typeof value === "object" ? value : null;
}

export function idOf(
  value: string | { id: string } | null | undefined,
): string {
  if (!value) return "";
  return typeof value === "string" ? value : value.id;
}

export function animalLabel(
  a: { tag: string; name?: string } | null | undefined,
): string {
  if (!a) return "";
  return a.name ? `${a.name} · Tag ${a.tag}` : `Tag ${a.tag}`;
}

/** Rupees with thousands separators, e.g. "Rs 12,500". Whole rupees unless there are paisa. */
export function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n < 0 ? "-" : "";
  const value = Math.abs(n).toLocaleString("en-PK", {
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  });
  return `${sign}Rs ${value}`;
}

/** Short rupee figure for chart axes: 950, 12.5k, 1.2M. */
export function formatMoneyShort(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${+(n / 1_000).toFixed(1)}k`;
  return String(Math.round(n));
}
