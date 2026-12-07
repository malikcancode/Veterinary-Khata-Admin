"use client";

import { useState } from "react";
import { HELP, type HelpTopic } from "@/lib/help";
import { useI18n } from "@/lib/i18n/provider";
import { InfoIcon } from "@/components/icons";

/** ⓘ button + "How this page works" card. Keep `open` in the parent so the card can sit below the header. */
export function useHelpToggle() {
  const [open, setOpen] = useState(false);
  return {
    open,
    toggle: () => setOpen((v) => !v),
    close: () => setOpen(false),
  };
}

export function HelpButton({
  open,
  onClick,
}: {
  open: boolean;
  onClick: () => void;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={t("help.button")}
      title={t("help.button")}
      className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full transition-colors ${
        open
          ? "bg-secondary text-white"
          : "text-ink/40 hover:bg-neutral/10 hover:text-ink"
      }`}
    >
      <InfoIcon className="size-[1.15rem]" />
    </button>
  );
}

export function HelpPanel({
  topic,
  onClose,
  className = "",
}: {
  topic: HelpTopic;
  onClose: () => void;
  className?: string;
}) {
  const { t, lang } = useI18n();
  const entry = HELP[lang]?.[topic] ?? HELP.en[topic];
  return (
    <div
      role="note"
      className={`rounded-xl bg-paper p-3.5 text-xs leading-5 text-ink/75 shadow-[0_4px_18px_rgba(11,43,46,0.06)] ring-1 ring-secondary/30 sm:p-4 sm:text-[0.8rem] ${className}`}
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-secondary" />
          <div className="min-w-0">
            <p className="font-semibold text-ink">{t("help.title")}</p>
            <p className="text-ink/65">{entry.intro}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-xs font-semibold text-secondary hover:underline"
        >
          {t("common.gotIt")}
        </button>
      </div>
      <ul className="space-y-1.5 ps-6">
        {entry.points.map((p) => (
          <li key={p} className="relative">
            <span className="absolute top-2 -start-3 size-1.5 rounded-full bg-secondary" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}
