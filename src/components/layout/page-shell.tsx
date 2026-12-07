"use client";

import type { ReactNode } from "react";
import type { HelpTopic } from "@/lib/help";
import {
  HelpButton,
  HelpPanel,
  useHelpToggle,
} from "@/components/ui/page-help";

export function PageShell({
  title,
  description,
  action,
  children,
  className = "",
  headerClassName = "",
  compactMobile = false,
  quiet = false,
  help,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  /** Phones: tighter padding, smaller heading, action on the right end of the title row. */
  compactMobile?: boolean;
  /** Smaller, less prominent heading on every screen size (implies compactMobile). */
  quiet?: boolean;
  /** Adds an ⓘ button next to the title that explains how this page works. */
  help?: HelpTopic;
}) {
  const helpState = useHelpToggle();
  const helpButton = help ? (
    <HelpButton open={helpState.open} onClick={helpState.toggle} />
  ) : null;
  const helpPanel =
    help && helpState.open ? (
      <HelpPanel topic={help} onClose={helpState.close} className="mb-4" />
    ) : null;

  if (quiet) {
    return (
      <main
        className={`flex flex-1 flex-col bg-surface px-4 py-5 sm:px-8 sm:py-8 ${className}`}
      >
        <div
          className={`mb-4 flex items-center justify-between gap-3 sm:mb-5 ${headerClassName}`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <h1 className="text-xl leading-tight font-semibold tracking-[-0.01em] text-primary sm:text-2xl">
                {title}
              </h1>
              {helpButton}
            </div>
            {description ? (
              <p className="mt-0.5 max-w-[62ch] text-xs leading-5 text-ink/60 sm:text-sm">
                {description}
              </p>
            ) : null}
          </div>
          {action ? (
            <div className="flex shrink-0 items-center gap-2">{action}</div>
          ) : null}
        </div>
        {helpPanel}
        {children}
      </main>
    );
  }

  if (compactMobile) {
    return (
      <main
        className={`flex flex-1 flex-col bg-surface px-4 py-5 sm:px-8 sm:py-9 ${className}`}
      >
        <div className={`mb-4 sm:mb-6 ${headerClassName}`}>
          <div className="flex items-center justify-between gap-3 sm:items-end">
            <div className="flex min-w-0 items-center gap-1 sm:items-end sm:gap-2">
              <h1 className="min-w-0 text-[1.65rem] leading-tight font-semibold tracking-[-0.02em] text-primary sm:text-[2.35rem] sm:leading-none sm:tracking-[-0.03em]">
                {title}
              </h1>
              {helpButton}
            </div>
            {action ? <div className="shrink-0">{action}</div> : null}
          </div>
          <p className="mt-1.5 max-w-[60ch] text-sm leading-6 text-ink/70 sm:mt-3 sm:text-base sm:leading-7 sm:text-ink/75">
            {description}
          </p>
        </div>
        {helpPanel}
        {children}
      </main>
    );
  }

  return (
    <main
      className={`flex flex-1 flex-col bg-surface px-5 py-7 sm:px-8 sm:py-9 ${className}`}
    >
      <div
        className={`mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${headerClassName}`}
      >
        <div>
          <div className="flex items-end gap-2">
            <h1 className="text-[2.35rem] leading-none font-semibold tracking-[-0.03em] text-primary">
              {title}
            </h1>
            {helpButton}
          </div>
          <p className="mt-3 max-w-[60ch] text-base leading-7 text-ink/75">
            {description}
          </p>
        </div>
        {action}
      </div>
      {helpPanel}
      {children}
    </main>
  );
}
