"use client";

import { useI18n } from "@/lib/i18n/provider";

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Cow: short upturned horns, ears out to the side, long face. */
function CowHead({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <path
        d="M18.5 14.5c-1.6-1.4-2.2-3.4-1.4-5.4M29.5 14.5c1.6-1.4 2.2-3.4 1.4-5.4"
        {...line}
      />
      <path
        d="M16.5 19c-3.2-1.2-6.4-.6-8.5 1.8 2.6 1.6 5.6 1.9 8.6.9M31.5 19c3.2-1.2 6.4-.6 8.5 1.8-2.6 1.6-5.6 1.9-8.6.9"
        {...line}
      />
      <path
        d="M16.5 17.5c0-3 3.3-4.5 7.5-4.5s7.5 1.5 7.5 4.5l-1.2 11.2H17.7z"
        {...line}
      />
      <rect x="16.5" y="28" width="15" height="9.5" rx="4.75" {...line} />
      <circle cx="21.2" cy="32.8" r="0.9" fill="currentColor" />
      <circle cx="26.8" cy="32.8" r="0.9" fill="currentColor" />
      <circle cx="20.6" cy="21.6" r="1.15" fill="currentColor" />
      <circle cx="27.4" cy="21.6" r="1.15" fill="currentColor" />
      <path d="M22 16.4c1.3.8 2.7.8 4 0" {...line} strokeWidth={1.4} />
    </svg>
  );
}

/** Buffalo: wide crescent horns sweeping back, broad face, drooping ears. */
function BuffaloHead({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <path
        d="M17 16.5c-4.6-2.4-9.6-1.6-12 2.4-.9 1.6-1 3.4-.2 5 1.2-3.2 4.6-4.8 9-3.8M31 16.5c4.6-2.4 9.6-1.6 12 2.4.9 1.6 1 3.4.2 5-1.2-3.2-4.6-4.8-9-3.8"
        {...line}
      />
      <path
        d="M16.6 21.5c-2 .6-3.4 2-3.8 3.8 1.8.4 3.4 0 4.6-1.1M31.4 21.5c2 .6 3.4 2 3.8 3.8-1.8.4-3.4 0-4.6-1.1"
        {...line}
      />
      <path
        d="M16.5 18c0-3.3 3.3-5 7.5-5s7.5 1.7 7.5 5l-.9 10.7H17.4z"
        {...line}
      />
      <rect x="15.5" y="28" width="17" height="10" rx="5" {...line} />
      <circle cx="20.8" cy="33" r="0.95" fill="currentColor" />
      <circle cx="27.2" cy="33" r="0.95" fill="currentColor" />
      <circle cx="20.6" cy="22.4" r="1.15" fill="currentColor" />
      <circle cx="27.4" cy="22.4" r="1.15" fill="currentColor" />
    </svg>
  );
}

/**
 * Veterinary Khata loader: a cow and a buffalo take turns inside a spinning
 * ring, with a heartbeat trace below. Still (cow only) for reduced motion.
 */
export function VetLoader({
  label,
  size = "page",
  className = "",
}: {
  label?: string;
  size?: "page" | "section";
  className?: string;
}) {
  const { t } = useI18n();
  const page = size === "page";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`vet-loader flex flex-col items-center justify-center text-center ${
        page ? "gap-4 py-16" : "gap-3 py-10"
      } ${className}`}
    >
      <div className={`relative ${page ? "size-28" : "size-20"}`}>
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="absolute inset-0 size-full"
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="var(--mint)"
            strokeOpacity="0.4"
            strokeWidth="5"
          />
          <circle
            className="vet-loader-spin"
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="var(--secondary)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="72 217"
          />
        </svg>
        <div className="absolute inset-[11%] flex items-center justify-center rounded-full bg-paper shadow-[0_10px_24px_-14px_rgba(11,43,46,0.45)]">
          <CowHead className="vet-loader-cow absolute size-[78%] text-primary" />
          <BuffaloHead className="vet-loader-buffalo absolute size-[78%] text-primary" />
        </div>
        <span
          aria-hidden="true"
          className={`absolute end-0 bottom-0 inline-flex items-center justify-center rounded-full bg-secondary text-white ring-4 ring-ground ${
            page ? "size-8" : "size-6"
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-[55%]">
            <path d="M12 6v12M6 12h12" {...line} strokeWidth={3} />
          </svg>
        </span>
      </div>

      <svg
        viewBox="0 0 120 24"
        aria-hidden="true"
        className={`text-accent ${page ? "h-6 w-32" : "h-5 w-24"}`}
      >
        <path
          className="vet-loader-pulse"
          pathLength={1}
          d="M2 14h34l5-6 5 6h8l5-12 6 20 5-14 4 6h44"
          {...line}
          strokeWidth={2.2}
        />
      </svg>

      <p className={`font-medium text-ink/65 ${page ? "text-sm" : "text-xs"}`}>
        {label ?? t("loader.label")}
      </p>
    </div>
  );
}
