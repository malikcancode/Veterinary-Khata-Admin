"use client";

import Image from "next/image";
import { useI18n } from "@/lib/i18n/provider";
import { LogoMark } from "@/components/brand/logo-mark";
import { BellIcon, HealthIcon, MilkIcon } from "@/components/icons";

const HERO_IMAGE = {
  src: "/What_Is_Livestock_Traceability.jpg",
  alt: "A tagged cow with veterinary tools, medicine and the livestock records app",
  width: 1536,
  height: 1024,
};

/** A heartbeat trace drawn across the panel: the clinic's signature. */
function PulseLine({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <path
        className="pulse-draw"
        pathLength={1}
        d="M0 70 H170 l14 -10 12 10 H250 l12 -52 16 96 14 -62 10 18 H360 l12 -8 10 8 H600"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Brand() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark className="size-10 rounded-[0.6rem] ring-1 ring-white/25" />
      <p className="text-sm font-semibold text-white sm:text-base">
        {t("app.name")}
      </p>
    </div>
  );
}

const FEATURES = [
  { key: "login.f1", Icon: HealthIcon },
  { key: "login.f2", Icon: BellIcon },
  { key: "login.f3", Icon: MilkIcon },
] as const;

function Features({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {FEATURES.map(({ key, Icon }) => (
        <li
          key={key}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1.5 ps-1.5 pe-3.5 text-xs font-medium text-white ring-1 ring-white/15 lg:text-sm"
        >
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent text-primary-strong lg:size-7">
            <Icon className="size-3.5 lg:size-4" />
          </span>
          {t(key)}
        </li>
      ))}
    </ul>
  );
}

/** Phones and tablets: a curved teal header with the picture overlapping it. */
export function LoginHeroCompact() {
  return (
    <header className="relative lg:hidden">
      <div className="relative overflow-hidden rounded-b-[2.25rem] bg-primary px-5 pt-6 pb-28 sm:px-8">
        <Glow />
        <PulseLine className="absolute inset-x-0 bottom-2 h-20 w-full text-accent/40" />
        <div className="relative mx-auto max-w-md">
          <Brand />
          <Features className="mt-5 hidden sm:flex" />
        </div>
      </div>
      <div className="relative -mt-24 px-4 sm:px-8">
        <div className="mx-auto max-w-md overflow-hidden rounded-[1.5rem] bg-paper p-1.5 shadow-[0_20px_40px_-20px_rgba(11,43,46,0.45)] ring-1 ring-line">
          <Image
            {...HERO_IMAGE}
            alt={HERO_IMAGE.alt}
            loading="eager"
            fetchPriority="high"
            sizes="(max-width: 640px) 92vw, 28rem"
            className="aspect-[2/1] h-auto w-full rounded-[1.15rem] object-cover object-[50%_40%]"
          />
        </div>
      </div>
    </header>
  );
}

/** Desktop: the full-height brand panel. */
export function LoginHeroPanel() {
  const { t } = useI18n();
  return (
    <aside className="relative hidden overflow-hidden bg-primary lg:flex lg:min-h-dvh lg:flex-col lg:justify-between lg:p-10 xl:p-14">
      <Glow />
      <PulseLine className="absolute inset-x-0 top-[38%] h-28 w-full text-accent/25" />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]"
      />

      <div className="relative">
        <Brand />
        <p className="mt-10 max-w-[46ch] text-lg leading-8 text-mint/90">
          {t("login.subtitle")}
        </p>
      </div>

      <div className="relative my-8 rounded-[1.75rem] bg-paper p-2 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
        <Image
          {...HERO_IMAGE}
          alt={HERO_IMAGE.alt}
          loading="eager"
          fetchPriority="high"
          sizes="50vw"
          className="aspect-[16/8] h-auto max-h-[42dvh] w-full rounded-[1.35rem] object-cover object-[50%_40%]"
        />
      </div>

      <Features className="relative" />
    </aside>
  );
}

function Glow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full bg-secondary/50 blur-3xl"
    />
  );
}
