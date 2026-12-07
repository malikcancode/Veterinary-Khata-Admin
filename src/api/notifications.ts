import { request } from "./client";
import type { AppNotification, WhatsAppLink } from "@/types/api";

export const notificationsApi = {
  list: (params: { unread?: boolean; limit?: number } = {}) =>
    request<{ items: AppNotification[]; unread: number }>("/notifications", {
      query: {
        unread: params.unread ? "true" : undefined,
        limit: params.limit,
      },
    }),
  markRead: (id: string) =>
    request<void>(`/notifications/${id}/read`, { method: "POST" }),
  markAllRead: () =>
    request<void>("/notifications/read-all", { method: "POST" }),
  runCheck: () =>
    request<{ notified: number }>("/notifications/run-check", {
      method: "POST",
    }),
  testEmail: () =>
    request<{ sentTo: string }>("/notifications/test-email", {
      method: "POST",
    }),
  testWhatsApp: () =>
    request<{ sentTo: string }>("/notifications/test-whatsapp", {
      method: "POST",
    }),
};

/** The WhatsApp number that sends reminders, linked by QR or pairing code. */
export const whatsappLinkApi = {
  status: () => request<WhatsAppLink>("/whatsapp/link"),
  connect: (force = false) =>
    request<WhatsAppLink>("/whatsapp/link/connect", {
      method: "POST",
      body: { force },
    }),
  pairCode: (phone: string) =>
    request<WhatsAppLink>("/whatsapp/link/pair-code", {
      method: "POST",
      body: { phone },
    }),
  disconnect: () =>
    request<WhatsAppLink>("/whatsapp/link/disconnect", { method: "POST" }),
};

export const pushApi = {
  publicKey: () =>
    request<{ publicKey: string | null; configured: boolean }>(
      "/push/public-key",
    ),
  subscribe: (subscription: PushSubscriptionJSON) =>
    request<{ ok: true }>("/push/subscribe", {
      method: "POST",
      body: subscription,
    }),
  unsubscribe: (endpoint: string) =>
    request<void>("/push/unsubscribe", { method: "POST", body: { endpoint } }),
  test: () => request<{ delivered: number }>("/push/test", { method: "POST" }),
};
