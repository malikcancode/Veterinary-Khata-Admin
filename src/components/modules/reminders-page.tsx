"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { animalsApi, errorMessage, isQueued, remindersApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { dayKey, formatDate, refOf, todayKey } from "@/lib/format";
import { reminderTypeLabel } from "@/lib/labels";
import {
  REMINDER_TYPES,
  type AnimalRef,
  type Reminder,
  type ReminderType,
} from "@/types/api";
import {
  CalendarIcon,
  ChevronIcon,
  MoreIcon,
  PlusIcon,
  RemindersIcon,
} from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { TaskItem, reminderState } from "@/components/reminders/task-item";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  ErrorState,
  Modal,
  SkeletonRows,
} from "@/components/ui/feedback";
import { Field, Input, Select, TextArea } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { FilterChips, Section } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";

type View = "active" | "history";
const HISTORY_PAGE = 10;

/** Type and animal filters shared by the list, calendar and history views. */
type TaskFilters = { type: ReminderType | ""; animal: string };
const NO_FILTERS: TaskFilters = { type: "", animal: "" };
const query = (f: TaskFilters) => ({
  type: f.type || undefined,
  animal: f.animal || undefined,
});

export function RemindersPage() {
  const { t } = useI18n();
  const [view, setView] = useState<View>("active");
  const [layout, setLayout] = useState<"list" | "calendar">("list");
  const [creating, setCreating] = useState(false);
  const [filters, setFilters] = useState<TaskFilters>(NO_FILTERS);

  return (
    <PageShell
      quiet
      help="reminders"
      title={t("remindersPage.title")}
      description={t("remindersPage.subtitle")}
      action={
        <Button size="sm" onClick={() => setCreating(true)}>
          <PlusIcon className="size-4" />
          {t("remindersPage.new")}
        </Button>
      }
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <FilterChips
          label={t("remindersPage.title")}
          value={view}
          onChange={setView}
          options={[
            { value: "active", label: t("remindersPage.active") },
            { value: "history", label: t("remindersPage.history") },
          ]}
        />
        {view === "active" ? (
          <div className="inline-flex shrink-0 rounded-xl bg-paper p-0.5 shadow-[0_2px_10px_rgba(11,43,46,0.06)]">
            {(["list", "calendar"] as const).map((v) => {
              const label =
                v === "list"
                  ? t("remindersPage.list")
                  : t("remindersPage.calendar");
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setLayout(v)}
                  aria-pressed={layout === v}
                  aria-label={label}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[0.6rem] px-2.5 text-xs font-semibold ${
                    layout === v
                      ? "bg-primary text-white"
                      : "text-ink/70 hover:text-ink"
                  }`}
                >
                  {v === "list" ? (
                    <RemindersIcon className="size-4" />
                  ) : (
                    <CalendarIcon className="size-4" />
                  )}
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      <p className="mb-3 text-[0.7rem] leading-snug text-ink/60 sm:text-xs">
        {t(
          view === "active"
            ? "remindersPage.activeHint"
            : "remindersPage.historyHint",
        )}
      </p>

      <FilterBar value={filters} onChange={setFilters} />

      {view === "history" ? (
        <HistoryList filters={filters} />
      ) : layout === "list" ? (
        <ActiveList filters={filters} />
      ) : (
        <ReminderCalendar filters={filters} />
      )}

      <ReminderEditor open={creating} onClose={() => setCreating(false)} />
    </PageShell>
  );
}

/** Filter by reminder type and by animal; a Clear button appears once set. */
function FilterBar({
  value,
  onChange,
}: {
  value: TaskFilters;
  onChange: (next: TaskFilters) => void;
}) {
  const { t } = useI18n();
  const { data: animals } = useQuery(["animals", "filter-all"], () =>
    animalsApi.list({ limit: 500 }),
  );
  const active = Boolean(value.type || value.animal);
  return (
    <div
      role="search"
      aria-label={t("remindersPage.filters")}
      className="mb-3 grid grid-cols-2 gap-2 rounded-2xl bg-surface p-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
    >
      <label className="min-w-0">
        <span className={FILTER_LABEL}>{t("remindersPage.type")}</span>
        <Select
          value={value.type}
          onChange={(e) =>
            onChange({ ...value, type: e.target.value as ReminderType | "" })
          }
          className="h-9 text-xs"
        >
          <option value="">{t("remindersPage.allTypes")}</option>
          {REMINDER_TYPES.map((type) => (
            <option key={type} value={type}>
              {reminderTypeLabel(t, type)}
            </option>
          ))}
        </Select>
      </label>
      <label className="min-w-0">
        <span className={FILTER_LABEL}>{t("common.animal")}</span>
        <Select
          value={value.animal}
          onChange={(e) => onChange({ ...value, animal: e.target.value })}
          className="h-9 text-xs"
        >
          <option value="">{t("remindersPage.allAnimals")}</option>
          {(animals?.items ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              Tag {a.tag}
              {a.name ? ` · ${a.name}` : ""}
            </option>
          ))}
        </Select>
      </label>
      {active ? (
        <div className="col-span-2 flex justify-end sm:col-span-1">
          <Button
            size="sm"
            variant="ghost"
            className="h-9"
            onClick={() => onChange(NO_FILTERS)}
          >
            {t("remindersPage.clearFilters")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** Reminders that have not rung yet, or ring today. */
function ActiveList({ filters }: { filters: TaskFilters }) {
  const { t } = useI18n();
  const toast = useToast();
  const [editing, setEditing] = useState<Reminder | null>(null);
  const params = { view: "active" as const, ...query(filters) };
  const { data, error, loading, refetch } = useQuery(
    ["reminders", "active", params],
    () => remindersApi.list(params),
  );
  const filtered = Boolean(filters.type || filters.animal);
  const items = data?.items ?? [];
  const today = data?.today;
  const ringing = items.filter((r) => reminderState(r, today) === "today");
  const upcoming = items.filter((r) => reminderState(r, today) === "upcoming");

  async function cancel(r: Reminder) {
    try {
      await remindersApi.cancel(r.id);
      invalidate("reminders", "dashboard", "animal");
      toast(t("remindersPage.cancelled"));
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  if (error && !data)
    return <ErrorState error={error} onRetry={() => void refetch()} />;

  const group = (title: string, list: Reminder[]) =>
    list.length ? (
      <div>
        <h3 className="mb-1.5 text-xs font-semibold text-ink/60">
          {title} · {list.length}
        </h3>
        <ul className="grid gap-2 md:grid-cols-2">
          {list.map((r) => (
            <TaskItem
              key={r.id}
              reminder={r}
              today={today}
              stacked
              trailing={
                <RowMenu
                  label={r.title}
                  items={[
                    { label: t("common.edit"), onSelect: () => setEditing(r) },
                    {
                      label: t("remindersPage.cancelTask"),
                      onSelect: () => void cancel(r),
                      danger: true,
                    },
                  ]}
                />
              }
            />
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <Section bodyClassName="space-y-4 pt-1">
      {loading && !data ? (
        <SkeletonRows rows={4} />
      ) : items.length === 0 ? (
        <EmptyState>
          {t(filtered ? "remindersPage.noMatch" : "remindersPage.activeEmpty")}
        </EmptyState>
      ) : (
        <>
          {group(t("remindersPage.ringsToday"), ringing)}
          {group(t("reminderState.upcoming"), upcoming)}
        </>
      )}
      <ReminderEditor
        open={Boolean(editing)}
        reminder={editing ?? undefined}
        onClose={() => setEditing(null)}
      />
    </Section>
  );
}

/** Expired, done and cancelled reminders, filterable by due date too. */
function HistoryList({ filters: shared }: { filters: TaskFilters }) {
  const { t } = useI18n();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  // Back to page 1 whenever the shared filters change.
  const sharedKey = `${shared.type}|${shared.animal}`;
  const [lastShared, setLastShared] = useState(sharedKey);
  if (lastShared !== sharedKey) {
    setLastShared(sharedKey);
    setPage(1);
  }
  const filters = {
    view: "history" as const,
    ...query(shared),
    from: dateFrom || undefined,
    to: dateTo || undefined,
    page,
    limit: HISTORY_PAGE,
  };
  const { data, error, loading, refetch } = useQuery(
    ["reminders", "history", filters],
    () => remindersApi.list(filters),
  );
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / HISTORY_PAGE));
  const dated = Boolean(dateFrom || dateTo);
  const filtered = dated || Boolean(shared.type || shared.animal);
  const update = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <Section bodyClassName="pt-1">
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <label>
          <span className={FILTER_LABEL}>{t("remindersPage.from")}</span>
          <Input
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(e) => update(() => setDateFrom(e.target.value))}
            className="h-9 text-xs"
          />
        </label>
        <label>
          <span className={FILTER_LABEL}>{t("remindersPage.to")}</span>
          <Input
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => update(() => setDateTo(e.target.value))}
            className="h-9 text-xs"
          />
        </label>
        {dated ? (
          <div className="col-span-2 flex justify-end sm:col-span-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-9"
              onClick={() =>
                update(() => {
                  setDateFrom("");
                  setDateTo("");
                })
              }
            >
              {t("remindersPage.clearDates")}
            </Button>
          </div>
        ) : null}
      </div>

      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : loading && !data ? (
        <SkeletonRows rows={5} />
      ) : items.length === 0 ? (
        <EmptyState>
          {t(filtered ? "remindersPage.noMatch" : "remindersPage.historyEmpty")}
        </EmptyState>
      ) : (
        <>
          <ul className="grid gap-2 md:grid-cols-2">
            {items.map((r) => (
              <TaskItem key={r.id} reminder={r} today={data?.today} stacked />
            ))}
          </ul>
          <Pagination
            page={page}
            pageCount={pageCount}
            from={(page - 1) * HISTORY_PAGE + 1}
            to={(page - 1) * HISTORY_PAGE + items.length}
            total={total}
            onChange={setPage}
          />
        </>
      )}
    </Section>
  );
}

const FILTER_LABEL =
  "mb-1 block text-[0.65rem] font-semibold text-ink/60 sm:text-xs";

/** Small "⋯" menu anchored to the right end of a row. */
function RowMenu({
  label,
  items,
}: {
  label: string;
  items: Array<{
    label: string;
    onSelect?: () => void;
    href?: string;
    danger?: boolean;
  }>;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const itemClass = (danger?: boolean) =>
    `block w-full px-3 py-2 text-start text-sm ${danger ? "text-danger hover:bg-danger-soft" : "text-ink hover:bg-surface"}`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("common.more")}: ${label}`}
        className="inline-flex size-8 items-center justify-center rounded-lg text-ink/55 hover:bg-surface hover:text-ink"
      >
        <MoreIcon className="size-5" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute end-0 top-9 z-30 w-44 overflow-hidden rounded-xl bg-paper py-1 shadow-[0_12px_32px_rgba(11,43,46,0.16)]"
        >
          {items.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                role="menuitem"
                href={item.href}
                className={itemClass(item.danger)}
              >
                {item.label}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onSelect?.();
                }}
                className={itemClass(item.danger)}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}

function monthStart(key: string) {
  return `${key.slice(0, 7)}-01`;
}

function shiftMonth(key: string, delta: number) {
  const d = new Date(`${monthStart(key)}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 10);
}

function ReminderCalendar({ filters: shared }: { filters: TaskFilters }) {
  const { t, lang } = useI18n();
  const today = todayKey();
  const [month, setMonth] = useState(monthStart(today));
  const [selected, setSelected] = useState<string>(today);

  const first = new Date(`${month}T00:00:00Z`);
  const startOffset = (first.getUTCDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const gridStart = new Date(first);
  gridStart.setUTCDate(1 - startOffset);
  const cells = Array.from(
    { length: Math.ceil((startOffset + daysInMonth) / 7) * 7 },
    (_, i) => {
      const d = new Date(gridStart);
      d.setUTCDate(gridStart.getUTCDate() + i);
      return d.toISOString().slice(0, 10);
    },
  );

  const filters = {
    status: "all" as const,
    ...query(shared),
    from: cells[0],
    to: cells[cells.length - 1],
    limit: 1000,
  };
  const { data, loading, error, refetch } = useQuery(
    ["reminders", "calendar", filters],
    () => remindersApi.list(filters),
  );
  const byDay = useMemo(() => {
    const map = new Map<string, Reminder[]>();
    for (const r of data?.items ?? []) {
      if (r.status === "cancelled") continue;
      const k = dayKey(r.dueDate);
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return map;
  }, [data]);
  const dayItems = byDay.get(selected) ?? [];
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(lang === "ur" ? "ur-PK" : "en-GB", {
      weekday: "short",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2024, 0, 1 + i))),
  );

  if (error && !data)
    return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] xl:items-start">
      <Section bodyClassName="px-3 sm:px-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink sm:text-[0.95rem]">
            {formatDate(month, lang, { month: "long", year: "numeric" })}
            {loading ? (
              <span className="ms-2 text-xs text-ink/50">…</span>
            ) : null}
          </h2>
          <div className="flex items-center gap-1">
            {month !== monthStart(today) ? (
              <button
                type="button"
                onClick={() => {
                  setMonth(monthStart(today));
                  setSelected(today);
                }}
                className="h-8 rounded-lg px-2.5 text-xs font-semibold text-ink/70 hover:bg-surface hover:text-ink"
              >
                {t("common.today")}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setMonth((m) => shiftMonth(m, -1))}
              aria-label={t("common.previous")}
              className="inline-flex size-8 items-center justify-center rounded-lg text-ink/70 hover:bg-surface hover:text-ink"
            >
              <ChevronIcon className="size-4 rotate-180 rtl:rotate-0" />
            </button>
            <button
              type="button"
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              aria-label={t("common.next")}
              className="inline-flex size-8 items-center justify-center rounded-lg text-ink/70 hover:bg-surface hover:text-ink"
            >
              <ChevronIcon className="size-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[0.7rem] font-medium text-ink/50 sm:text-xs">
          {weekdays.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((key) => {
            const items = byDay.get(key) ?? [];
            const inMonth = key.slice(0, 7) === month.slice(0, 7);
            const past = key < today;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                aria-pressed={selected === key}
                aria-label={`${formatDate(key, lang)}: ${items.length}`}
                className={`flex min-h-12 flex-col items-center rounded-lg border p-1 text-start sm:min-h-24 sm:items-start sm:rounded-xl sm:p-2 ${
                  selected === key
                    ? "border-secondary bg-secondary/10"
                    : "border-transparent bg-surface hover:border-neutral/15"
                } ${inMonth ? "" : "opacity-40"}`}
              >
                <span
                  className={`text-xs font-semibold sm:text-sm ${
                    key === today
                      ? "rounded-full bg-primary px-1.5 text-white"
                      : "text-ink"
                  }`}
                >
                  {Number(key.slice(8))}
                </span>
                <span className="mt-1 hidden w-full space-y-0.5 sm:block">
                  {items.slice(0, 2).map((r) => (
                    <span
                      key={r.id}
                      className={`block truncate rounded px-1 py-0.5 text-[10px] font-medium ${
                        reminderState(r, today) === "expired"
                          ? "bg-neutral/10 text-ink/50"
                          : key === today
                            ? "bg-secondary text-white"
                            : "bg-secondary/25 text-ink"
                      }`}
                    >
                      {r.title}
                    </span>
                  ))}
                  {items.length > 2 ? (
                    <span className="block text-[10px] text-ink/55">
                      +{items.length - 2}
                    </span>
                  ) : null}
                </span>
                {items.length ? (
                  <span
                    className={`mt-auto size-1.5 rounded-full sm:hidden ${past ? "bg-neutral/40" : "bg-secondary"}`}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </Section>
      <Section
        title={formatDate(selected, lang, {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        action={
          dayItems.length ? (
            <span className="text-xs font-medium text-ink/55">
              {dayItems.length}
            </span>
          ) : null
        }
      >
        {dayItems.length === 0 ? (
          <p className="text-xs text-ink/60 sm:text-sm">
            {t("remindersPage.empty")}
          </p>
        ) : (
          <ul className="space-y-2">
            {dayItems.map((r) => (
              <TaskItem key={r.id} reminder={r} stacked today={data?.today} />
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

export function ReminderEditor({
  open,
  onClose,
  reminder,
}: {
  open: boolean;
  onClose: () => void;
  reminder?: Reminder;
}) {
  const { t } = useI18n();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={reminder ? reminder.title : t("remindersPage.new")}
    >
      {open ? (
        <ReminderEditorForm
          key={reminder?.id ?? "new"}
          reminder={reminder}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

function ReminderEditorForm({
  reminder,
  onClose,
}: {
  reminder?: Reminder;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [title, setTitle] = useState(reminder?.title ?? "");
  const [animal, setAnimal] = useState(
    refOf<AnimalRef>(reminder?.animal)?.id ?? "",
  );
  const [dueDate, setDueDate] = useState(
    dayKey(reminder?.dueDate) || todayKey(),
  );
  const [notes, setNotes] = useState(reminder?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { data: animals } = useQuery(
    ["animals", "active-all"],
    () => animalsApi.list({ status: "active", limit: 500 }),
    {
      enabled: !reminder,
    },
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Give the reminder a title");
      return;
    }
    setSaving(true);
    try {
      if (reminder) {
        await remindersApi.update(reminder.id, {
          title: title.trim(),
          dueDate,
          notes,
        });
      } else {
        const r = await remindersApi.create({
          type: "custom",
          title: title.trim(),
          animal: animal || null,
          dueDate,
          notes,
        });
        if (isQueued(r)) toast(t("common.queued"), "info");
      }
      invalidate("reminders", "dashboard", "animal");
      toast(`${title.trim()} ✓`);
      onClose();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label={t("field.title")} htmlFor="r-title" error={error}>
        <Input
          id="r-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          autoFocus
        />
      </Field>
      {!reminder ? (
        <Field label={t("common.animal")} htmlFor="r-animal" optional>
          <Select
            id="r-animal"
            value={animal}
            onChange={(e) => setAnimal(e.target.value)}
          >
            <option value="">{t("remindersPage.farmTask")}</option>
            {(animals?.items ?? []).map((a) => (
              <option key={a.id} value={a.id}>
                Tag {a.tag}
                {a.name ? ` · ${a.name}` : ""}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <div className="grid gap-4">
        <Field label={t("field.dueDate")} htmlFor="r-due">
          <Input
            id="r-due"
            type="date"
            value={dueDate}
            min={todayKey()}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </Field>
      </div>
      <Field label={t("field.notes")} htmlFor="r-notes" optional>
        <TextArea
          id="r-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={saving}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}
