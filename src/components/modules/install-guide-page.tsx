"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/logo-mark";
import { ChevronIcon, DoneIcon } from "@/components/icons";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/en";
import {
  canPromptInstall,
  isStandalone,
  onInstallChange,
  promptInstall,
} from "@/lib/install";

type Device = "android" | "iphone" | "desktop";

const GUIDES: Record<Device, { title: MessageKey; steps: MessageKey[] }> = {
  android: {
    title: "install.android",
    steps: ["install.a1", "install.a2", "install.a3", "install.a4"],
  },
  iphone: {
    title: "install.iphone",
    steps: ["install.i1", "install.i2", "install.i3", "install.i4"],
  },
  desktop: {
    title: "install.desktop",
    steps: ["install.d1", "install.d2", "install.d3"],
  },
};

const noop = () => () => {};

function detectDevice(): Device {
  const ua = navigator.userAgent;
  const iPadOs = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOs) return "iphone";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

export function InstallGuidePage() {
  const { t } = useI18n();
  const installed = useSyncExternalStore(
    onInstallChange,
    isStandalone,
    () => false,
  );
  const canPrompt = useSyncExternalStore(
    onInstallChange,
    canPromptInstall,
    () => false,
  );
  const device = useSyncExternalStore<Device | null>(
    noop,
    detectDevice,
    () => null,
  );
  const [busy, setBusy] = useState(false);

  const order: Device[] = device
    ? [
        device,
        ...(["android", "iphone", "desktop"] as Device[]).filter(
          (d) => d !== device,
        ),
      ]
    : ["android", "iphone", "desktop"];

  async function install() {
    setBusy(true);
    try {
      await promptInstall();
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell
      quiet
      title={t("install.title")}
      description={t("install.subtitle")}
    >
      <Link
        href="/settings"
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:text-primary"
      >
        <ChevronIcon className="size-4 rotate-180 rtl:rotate-0" />
        {t("install.back")}
      </Link>

      <section className="surface-card overflow-hidden rounded-[1.25rem]">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <LogoMark className="size-16 rounded-[1rem] shadow-[0_12px_24px_-12px_rgba(14,79,84,0.6)]" />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-primary">
              {t("app.name")}
            </p>
            <ul className="mt-2 space-y-1.5">
              {(["install.why1", "install.why2", "install.why3"] as const).map(
                (k) => (
                  <li
                    key={k}
                    className="flex items-start gap-2 text-sm text-ink/75"
                  >
                    <DoneIcon className="mt-0.5 size-4 shrink-0 text-secondary" />
                    {t(k)}
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-line bg-mint-soft/60 px-5 py-4 sm:px-6">
          {installed ? (
            <p className="flex items-center gap-2 text-sm font-semibold text-ok">
              <DoneIcon className="size-4" />
              {t("settingsPage.installed")}
            </p>
          ) : canPrompt ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-primary">{t("install.oneTap")}</p>
              <Button loading={busy} onClick={() => void install()}>
                {t("settingsPage.installNow")}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-primary">{t("install.after")}</p>
          )}
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {order.map((d) => {
          const guide = GUIDES[d];
          const mine = d === device;
          return (
            <section
              key={d}
              className={`surface-card rounded-[1.25rem] p-5 ${mine ? "ring-2 ring-secondary/60" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-primary sm:text-[0.95rem]">
                  {t(guide.title)}
                </h2>
                {mine ? (
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[0.7rem] font-semibold text-white">
                    {t("install.yourDevice")}
                  </span>
                ) : null}
              </div>
              <ol className="mt-4 space-y-3">
                {guide.steps.map((step, i) => (
                  <li
                    key={step}
                    className="flex gap-3 text-sm leading-6 text-ink/80"
                  >
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-mint-soft text-xs font-semibold text-secondary">
                      {i + 1}
                    </span>
                    {t(step)}
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>

      {installed || canPrompt ? (
        <p className="mt-4 text-xs leading-5 text-ink/60">
          {t("install.after")}
        </p>
      ) : null}
    </PageShell>
  );
}
