"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  authApi,
  errorMessage,
  notificationsApi,
  pushApi,
  settingsApi,
} from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import {
  currentPushState,
  disablePush,
  enablePush,
  type PushState,
} from "@/lib/push";
import type { FarmSettings, Language } from "@/types/api";
import { BellIcon, ChevronIcon, SettingsIcon } from "@/components/icons";
import { LogoMark } from "@/components/brand/logo-mark";
import { PageShell } from "@/components/layout/page-shell";
import { Button, ButtonLink } from "@/components/ui/button";
import { ErrorState, LoadingBlock } from "@/components/ui/feedback";
import { Field, Input, Select, Toggle } from "@/components/ui/field";
import { Section, SettingRow } from "@/components/ui/section";
import {
  WhatsAppLinkPanel,
  useWhatsAppLink,
} from "@/components/settings/whatsapp-link";
import { useToast } from "@/components/ui/toast";

const TIMEZONES = [
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Africa/Nairobi",
  "Australia/Sydney",
  "UTC",
];

type FarmDraft = Pick<FarmSettings, "farmName" | "timezone" | "language">;

export function SettingsPageView() {
  const { t } = useI18n();
  const { data, error, refetch } = useQuery(["settings"], () =>
    settingsApi.get(),
  );

  return (
    <PageShell
      quiet
      help="settings"
      title={t("settingsPage.title")}
      description={t("settingsPage.subtitle")}
    >
      {error && !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : null}
      {!data ? (
        !error ? (
          <LoadingBlock />
        ) : null
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div className="flex flex-col gap-4">
            <FarmSection
              key={data.settings.id + data.settings.farmName}
              settings={data.settings}
            />
            <InstallLink />
            <NotificationsSection
              settings={data.settings}
              emailConfigured={data.server.emailConfigured}
              pushConfigured={data.server.pushConfigured}
              whatsappConfigured={data.server.whatsappConfigured}
              whatsappProvider={data.server.whatsappProvider ?? "cloud"}
            />
          </div>
          <div className="flex flex-col gap-4">
            <AccountSection />
          </div>
        </div>
      )}
    </PageShell>
  );
}

/* --------------------------------------------------------------- Install */

function InstallLink() {
  const { t } = useI18n();
  return (
    <section className="surface-card flex flex-wrap items-center gap-3 rounded-[1.25rem] p-4 sm:flex-nowrap sm:p-5">
      <LogoMark className="size-11 self-start rounded-[0.8rem] sm:self-center" />
      <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
        <h2 className="text-sm font-semibold text-primary sm:text-[0.95rem]">
          {t("settingsPage.install")}
        </h2>
        <p className="mt-0.5 text-xs leading-5 text-ink/60">
          {t("settingsPage.installHint")}
        </p>
      </div>
      <ButtonLink
        href="/settings/install"
        variant="outline"
        size="sm"
        className="ms-auto shrink-0"
      >
        {t("install.open")}
        <ChevronIcon className="size-3.5 rtl:rotate-180" />
      </ButtonLink>
    </section>
  );
}

/* ------------------------------------------------------------------ Farm */

function FarmSection({ settings }: { settings: FarmSettings }) {
  const { t, setLang } = useI18n();
  const toast = useToast();
  const initial: FarmDraft = {
    farmName: settings.farmName,
    timezone: settings.timezone,
    language: settings.language,
  };
  const [draft, setDraft] = useState<FarmDraft>(initial);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft.farmName.trim()) {
      setNameError(t("settingsPage.farmNameRequired"));
      return;
    }
    setSaving(true);
    try {
      await settingsApi.update({
        farmName: draft.farmName.trim(),
        timezone: draft.timezone,
        language: draft.language,
      });
      setLang(draft.language);
      invalidate("settings", "dashboard", "reminders");
      toast(t("settingsPage.saved"));
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  const timezones = TIMEZONES.includes(draft.timezone)
    ? TIMEZONES
    : [draft.timezone, ...TIMEZONES];

  return (
    <Section
      icon={<SettingsIcon className="size-4" />}
      title={t("settingsPage.farm")}
    >
      <form
        onSubmit={onSubmit}
        noValidate
        className="space-y-3 [&_label]:mb-1 [&_label]:text-xs [&_label]:text-ink/70"
      >
        <Field
          label={t("settingsPage.farmName")}
          htmlFor="farmName"
          error={nameError}
        >
          <Input
            id="farmName"
            value={draft.farmName}
            invalid={!!nameError}
            onChange={(e) => {
              setNameError("");
              setDraft({ ...draft, farmName: e.target.value });
            }}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("settingsPage.timezone")} htmlFor="tz">
            <Select
              id="tz"
              value={draft.timezone}
              onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
            >
              {timezones.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("settingsPage.language")} htmlFor="lang">
            <Select
              id="lang"
              value={draft.language}
              onChange={(e) =>
                setDraft({ ...draft, language: e.target.value as Language })
              }
            >
              <option value="en">English</option>
              <option value="ur">اردو</option>
            </Select>
          </Field>
        </div>
        <div className="flex justify-end pt-1">
          <Button
            type="submit"
            size="sm"
            loading={saving}
            disabled={!dirty}
            className="px-5"
          >
            {t("common.save")}
          </Button>
        </div>
      </form>
    </Section>
  );
}

/* --------------------------------------------------------- Notifications */

function NotificationsSection({
  settings,
  emailConfigured,
  pushConfigured,
  whatsappConfigured,
  whatsappProvider,
}: {
  settings: FarmSettings;
  emailConfigured: boolean;
  pushConfigured: boolean;
  whatsappConfigured: boolean;
  whatsappProvider: "linked" | "cloud";
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [channels, setChannels] = useState(settings.notifications);
  const [email, setEmail] = useState(settings.notificationEmail);
  const [savedEmail, setSavedEmail] = useState(settings.notificationEmail);
  const [whatsapp, setWhatsapp] = useState(settings.whatsappNumber ?? "");
  const linked = whatsappProvider === "linked";
  const { data: link, refetch: refetchLink } = useWhatsAppLink();
  // Linked mode is ready once a sender number is online.
  const whatsappReady = linked
    ? link?.status === "CONNECTED"
    : whatsappConfigured;
  const sameAsSender = Boolean(
    linked && link?.phone && whatsapp.replace(/\D/g, "") === link.phone,
  );
  const [savedWhatsapp, setSavedWhatsapp] = useState(
    settings.whatsappNumber ?? "",
  );
  const [pushState, setPushState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    void currentPushState().then(setPushState);
  }, []);

  async function saveChannels(next: typeof channels) {
    const previous = channels;
    setChannels(next);
    try {
      await settingsApi.update({ notifications: next });
      invalidate("settings");
    } catch (error) {
      setChannels(previous);
      toast(errorMessage(error), "error");
    }
  }

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try {
      await fn();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  const pushProblem =
    pushState === "unsupported"
      ? t("settingsPage.pushUnsupported")
      : pushState === "denied"
        ? t("settingsPage.pushDenied")
        : !pushConfigured
          ? t("settingsPage.pushNotConfigured")
          : null;

  return (
    <Section
      icon={<BellIcon className="size-4" />}
      title={t("settingsPage.notifications")}
      description={t("settingsPage.notificationsHint")}
    >
      <div className="divide-y divide-neutral/10">
        <SettingRow
          title={t("settingsPage.inApp")}
          description={t("settingsPage.inAppHint")}
          control={
            <Toggle
              label={t("settingsPage.inApp")}
              checked={channels.inApp}
              onChange={(v) => void saveChannels({ ...channels, inApp: v })}
            />
          }
        />

        <SettingRow
          title={t("settingsPage.push")}
          description={
            pushProblem ??
            (pushState === "on"
              ? t("settingsPage.pushOnHere")
              : t("settingsPage.pushHint"))
          }
          control={
            <Toggle
              label={t("settingsPage.push")}
              checked={channels.push}
              onChange={(v) => void saveChannels({ ...channels, push: v })}
            />
          }
        >
          {!pushProblem && channels.push ? (
            <div className="flex flex-wrap justify-end gap-2">
              {pushState === "on" ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={busy === "push-off"}
                    onClick={() =>
                      void run("push-off", async () =>
                        setPushState(await disablePush()),
                      )
                    }
                  >
                    {t("settingsPage.disablePush")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={busy === "push-test"}
                    onClick={() =>
                      void run("push-test", async () => {
                        const r = await pushApi.test();
                        toast(
                          t("settingsPage.sentToDevices", { n: r.delivered }),
                        );
                      })
                    }
                  >
                    {t("settingsPage.testPush")}
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="dark"
                  loading={busy === "push-on"}
                  onClick={() =>
                    void run("push-on", async () =>
                      setPushState(await enablePush()),
                    )
                  }
                >
                  {t("settingsPage.enablePush")}
                </Button>
              )}
            </div>
          ) : null}
        </SettingRow>

        <SettingRow
          title={t("settingsPage.email")}
          description={
            emailConfigured
              ? t("settingsPage.emailHint")
              : t("settingsPage.emailNotConfigured")
          }
          control={
            <Toggle
              label={t("settingsPage.email")}
              checked={channels.email}
              onChange={(v) => void saveChannels({ ...channels, email: v })}
            />
          }
        >
          {channels.email ? (
            <div className="space-y-2">
              <label htmlFor="notifEmail" className="sr-only">
                {t("settingsPage.emailTo")}
              </label>
              <Input
                id="notifEmail"
                type="email"
                inputMode="email"
                placeholder={t("settingsPage.emailTo")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10"
              />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!emailConfigured || email !== savedEmail}
                  loading={busy === "email-test"}
                  onClick={() =>
                    void run("email-test", async () => {
                      const r = await notificationsApi.testEmail();
                      toast(t("settingsPage.sentTo", { email: r.sentTo }));
                    })
                  }
                >
                  {t("settingsPage.testEmail")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={busy === "email-save"}
                  disabled={email.trim() === savedEmail}
                  onClick={() =>
                    void run("email-save", async () => {
                      await settingsApi.update({
                        notificationEmail: email.trim(),
                      });
                      setSavedEmail(email.trim());
                      invalidate("settings");
                      toast(t("settingsPage.saved"));
                    })
                  }
                >
                  {t("common.save")}
                </Button>
              </div>
            </div>
          ) : null}
        </SettingRow>

        <SettingRow
          title={t("settingsPage.whatsapp")}
          description={
            whatsappReady
              ? t("settingsPage.whatsappHint")
              : linked
                ? t("settingsPage.whatsappLinkFirst")
                : t("settingsPage.whatsappNotConfigured")
          }
          control={
            <Toggle
              label={t("settingsPage.whatsapp")}
              checked={channels.whatsapp ?? false}
              onChange={(v) => void saveChannels({ ...channels, whatsapp: v })}
            />
          }
        >
          {channels.whatsapp ? (
            <div className="space-y-2">
              {linked ? (
                <WhatsAppLinkPanel
                  link={link}
                  onChange={() => void refetchLink()}
                />
              ) : null}
              <label
                htmlFor="notifWhatsapp"
                className="block pt-1 text-xs font-semibold text-ink/70"
              >
                {t("wa.sendTo")}
              </label>
              <Input
                id="notifWhatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder={t("settingsPage.whatsappTo")}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="h-10"
              />
              <p className="text-[0.7rem] text-ink/55 sm:text-xs">
                {t("settingsPage.whatsappFormat")}
              </p>
              {sameAsSender ? (
                <p className="text-[0.7rem] font-semibold text-warn sm:text-xs">
                  {t("wa.sameNumber")}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={
                    !whatsappReady ||
                    !savedWhatsapp ||
                    whatsapp.trim() !== savedWhatsapp
                  }
                  loading={busy === "wa-test"}
                  onClick={() =>
                    void run("wa-test", async () => {
                      const r = await notificationsApi.testWhatsApp();
                      toast(
                        t("settingsPage.sentTo", { email: `+${r.sentTo}` }),
                      );
                    })
                  }
                >
                  {t("settingsPage.testWhatsapp")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={busy === "wa-save"}
                  disabled={whatsapp.trim() === savedWhatsapp}
                  onClick={() =>
                    void run("wa-save", async () => {
                      const r = await settingsApi.update({
                        whatsappNumber: whatsapp.trim(),
                      });
                      const stored = r.settings.whatsappNumber ?? "";
                      setWhatsapp(stored);
                      setSavedWhatsapp(stored);
                      invalidate("settings");
                      toast(t("settingsPage.saved"));
                    })
                  }
                >
                  {t("common.save")}
                </Button>
              </div>
            </div>
          ) : null}
        </SettingRow>
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------- Account */

function AccountSection() {
  const { t } = useI18n();
  const toast = useToast();
  const { data } = useQuery(["me"], () => authApi.me());
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (next.length < 8) {
      setError(t("settingsPage.passwordTooShort"));
      return;
    }
    setSaving(true);
    try {
      await authApi.changePassword(current, next);
      setCurrent("");
      setNext("");
      toast(t("settingsPage.passwordChanged"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      title={t("settingsPage.account")}
      description={
        data ? t("settingsPage.signedInAs", { email: data.user.email }) : "…"
      }
    >
      <form
        onSubmit={onSubmit}
        noValidate
        className="space-y-3 [&_label]:mb-1 [&_label]:text-xs [&_label]:text-ink/70"
      >
        <p className="text-xs font-semibold text-ink">
          {t("settingsPage.changePassword")}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("settingsPage.currentPassword")} htmlFor="cur-pw">
            <Input
              id="cur-pw"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="h-10"
            />
          </Field>
          <Field
            label={t("settingsPage.newPassword")}
            htmlFor="new-pw"
            hint={t("settingsPage.passwordHint")}
          >
            <Input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className="h-10"
            />
          </Field>
        </div>
        {error ? (
          <p className="text-xs font-medium text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            variant="dark"
            loading={saving}
            disabled={!current || !next}
          >
            {t("settingsPage.updatePassword")}
          </Button>
        </div>
      </form>
    </Section>
  );
}
