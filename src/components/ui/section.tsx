import type { ReactNode } from "react";
import { AnimatedValue } from "./count-up";
import { Button } from "@/components/ui/button";

/** Quiet card: small title + optional hint, action on the right end. */
export function Section({
  title,
  description,
  icon,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const hasHeader = Boolean(title || description || action);
  return (
    <section className={`surface-card rounded-[1.25rem] ${className}`}>
      {hasHeader ? (
        <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <div className="min-w-0">
            {title ? (
              <h2 className="flex items-center gap-2 text-sm font-semibold text-primary sm:text-[0.95rem]">
                {icon ? (
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-mint-soft text-secondary">
                    {icon}
                  </span>
                ) : null}
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-xs leading-5 text-ink/60">
                {description}
              </p>
            ) : null}
          </div>
          {action ? (
            <div className="flex shrink-0 items-center gap-2">{action}</div>
          ) : null}
        </header>
      ) : null}
      <div
        className={`px-4 pb-4 sm:px-5 sm:pb-5 ${hasHeader ? "pt-3" : "pt-4 sm:pt-5"} ${bodyClassName}`}
      >
        {children}
      </div>
    </section>
  );
}

/** Label + description on the left, control on the right end; optional extra content below. */
export function SettingRow({
  title,
  description,
  control,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  control?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">{title}</p>
          {description ? (
            <p className="mt-0.5 text-xs leading-5 text-ink/60">
              {description}
            </p>
          ) : null}
        </div>
        {control ? <div className="shrink-0">{control}</div> : null}
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}

/** Compact row of figures in one card. */
export function StatStrip({
  items,
}: {
  items: Array<{
    label: string;
    value: ReactNode;
    alert?: boolean;
    hint?: ReactNode;
  }>;
}) {
  const cols = items.length >= 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3";
  return (
    <div
      className={`grid gap-px overflow-hidden rounded-[1.25rem] border border-line bg-line shadow-[0_1px_2px_rgba(11,43,46,0.04),0_10px_28px_-14px_rgba(11,43,46,0.16)] ${cols}`}
    >
      {items.map((item) => (
        <div key={item.label} className="bg-paper px-3 py-3 sm:px-5 sm:py-4">
          <p className="text-[0.7rem] leading-4 text-ink/60 sm:text-xs">
            {item.label}
          </p>
          <p
            className={`mt-1 truncate text-lg font-semibold tabular-nums sm:text-2xl ${
              item.alert ? "text-danger" : "text-primary"
            }`}
          >
            <AnimatedValue>{item.value}</AnimatedValue>
          </p>
          {item.hint ? (
            <div className="mt-0.5 truncate text-[0.65rem] text-ink/60 sm:text-xs">
              {item.hint}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** Filter chips that wrap onto the next line when space runs out. */
export function FilterChips<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode; count?: number }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors sm:text-[0.8rem] ${
              active
                ? "bg-primary text-white shadow-[0_4px_10px_-4px_rgba(14,79,84,0.5)]"
                : "bg-paper text-ink/75 ring-1 ring-line hover:bg-mint-soft hover:text-primary"
            }`}
          >
            {o.label}
            {o.count !== undefined ? (
              <span
                className={`rounded-full px-1.5 text-[0.65rem] ${active ? "bg-white/15" : "bg-surface"}`}
              >
                {o.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Sticky footer for settings-style forms; sits above the phone bottom bar. */
export function SaveBar({
  dirty,
  saving,
  saveLabel,
  unsavedLabel,
  onDiscard,
  discardLabel,
}: {
  dirty: boolean;
  saving: boolean;
  saveLabel: string;
  unsavedLabel: string;
  onDiscard?: () => void;
  discardLabel?: string;
}) {
  return (
    <div className="sticky bottom-[4.75rem] z-20 mt-4 flex items-center justify-end gap-2 rounded-2xl bg-paper/95 px-3 py-2.5 shadow-[0_8px_28px_rgba(11,43,46,0.12)] backdrop-blur md:bottom-4">
      {dirty ? (
        <span className="me-auto text-xs font-medium text-ink/60">
          {unsavedLabel}
        </span>
      ) : null}
      {dirty && onDiscard ? (
        <Button size="sm" variant="ghost" onClick={onDiscard} disabled={saving}>
          {discardLabel}
        </Button>
      ) : null}
      <Button
        type="submit"
        size="sm"
        loading={saving}
        disabled={!dirty}
        className="px-5"
      >
        {saveLabel}
      </Button>
    </div>
  );
}
