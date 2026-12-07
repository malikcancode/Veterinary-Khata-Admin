"use client";

import { useEffect, useState } from "react";
import { errorMessage, whatsappLinkApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import type { WhatsAppLink } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";

const LINKING = ["INITIALIZING", "QR_READY", "CODE_READY", "AUTHENTICATING"];

/** Live state of the linked sender number; polls while a link is in progress. */
export function useWhatsAppLink() {
  const query = useQuery(["whatsapp-link"], () => whatsappLinkApi.status());
  const { refetch } = query;
  const linking = LINKING.includes(query.data?.status ?? "");
  useEffect(() => {
    if (!linking) return;
    const id = setInterval(() => void refetch(), 2_000);
    return () => clearInterval(id);
  }, [linking, refetch]);
  return query;
}

/** Link the WhatsApp number that sends reminders: QR code or 8-character code. */
export function WhatsAppLinkPanel({
  link,
  onChange,
}: {
  link?: WhatsAppLink;
  onChange: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const status = link?.status ?? "DISCONNECTED";

  async function run(key: string, fn: () => Promise<unknown>) {
    setBusy(key);
    try {
      await fn();
      invalidate("settings");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
      onChange();
    }
  }

  const box = "rounded-2xl border border-neutral/15 p-3 sm:p-4";
  const label =
    "text-[0.7rem] font-semibold tracking-wide text-ink/55 uppercase";
  const steps = "text-xs leading-relaxed text-ink/70";

  if (link?.supported === false) {
    return (
      <div className={`${box} space-y-1.5 bg-surface/60`}>
        <p className={label}>{t("wa.senderTitle")}</p>
        <p className="text-sm font-semibold text-ink">
          {t("wa.unsupportedTitle")}
        </p>
        <p className={steps}>{t("wa.unsupportedHint")}</p>
      </div>
    );
  }

  if (status === "CONNECTED") {
    return (
      <div className={`${box} flex items-center justify-between gap-3`}>
        <div className="min-w-0">
          <p className={label}>{t("wa.senderTitle")}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
            <span className="size-2 shrink-0 rounded-full bg-accent" />
            {t("wa.linked", { phone: `+${link?.phone ?? ""}` })}
            {link?.name ? (
              <span className="truncate font-normal text-ink/60">
                · {link.name}
              </span>
            ) : null}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          loading={busy === "unlink"}
          onClick={() => void run("unlink", () => whatsappLinkApi.disconnect())}
        >
          {t("wa.unlink")}
        </Button>
      </div>
    );
  }

  return (
    <div className={`${box} space-y-3`}>
      <div>
        <p className={label}>{t("wa.senderTitle")}</p>
        <p className="mt-1 text-xs text-ink/70">{t("wa.senderHint")}</p>
      </div>

      {status === "INITIALIZING" ? (
        <p className="text-sm text-ink/70">{t("wa.starting")}</p>
      ) : status === "AUTHENTICATING" ? (
        <p className="text-sm font-semibold text-ink">{t("wa.linking")}</p>
      ) : status === "QR_READY" && link?.qr ? (
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-start sm:gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL from the API */}
          <img
            src={link.qr}
            alt="WhatsApp QR code"
            className="size-52 rounded-xl bg-white p-1"
          />
          <p className={steps}>{t("wa.scanSteps")}</p>
        </div>
      ) : status === "CODE_READY" && link?.pairingCode ? (
        <div className="space-y-2">
          <p className="text-center font-mono text-2xl font-bold tracking-[0.2em] text-ink sm:text-start">
            {link.pairingCode}
          </p>
          <p className={steps}>{t("wa.codeSteps")}</p>
        </div>
      ) : (
        <>
          {link?.error ? (
            <p className="text-xs font-semibold text-danger">{link.error}</p>
          ) : null}
          <div className="flex justify-end">
            <Button
              size="sm"
              loading={busy === "qr"}
              onClick={() =>
                void run("qr", () => whatsappLinkApi.connect(true))
              }
            >
              {t("wa.showQr")}
            </Button>
          </div>
          <div className="border-t border-neutral/10 pt-3">
            <p className="mb-1.5 text-xs font-semibold text-ink/70">
              {t("wa.orCode")}
            </p>
            <div className="flex gap-2">
              <Input
                type="tel"
                inputMode="tel"
                placeholder={t("wa.senderPhone")}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 min-w-0 flex-1 text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                disabled={phone.replace(/\D/g, "").length < 8}
                loading={busy === "code"}
                onClick={() =>
                  void run("code", () => whatsappLinkApi.pairCode(phone))
                }
              >
                {t("wa.getCode")}
              </Button>
            </div>
          </div>
        </>
      )}

      {LINKING.includes(status) ? (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            loading={busy === "cancel"}
            onClick={() =>
              void run("cancel", () => whatsappLinkApi.disconnect())
            }
          >
            {t("wa.cancel")}
          </Button>
        </div>
      ) : null}
      <p className="text-[0.65rem] text-ink/45">{t("wa.riskNote")}</p>
    </div>
  );
}
