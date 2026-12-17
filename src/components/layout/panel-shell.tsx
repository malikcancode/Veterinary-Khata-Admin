"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
  type TouchEvent,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { authApi, onUnauthorized, settingsApi } from "@/api";
import { clearQueryCache, invalidate, useQuery } from "@/hooks/use-query";
import { LogoMark } from "@/components/brand/logo-mark";
import { useI18n } from "@/lib/i18n/provider";
import { panelNav, mobileNav } from "@/lib/navigation";
import { SyncProvider } from "@/lib/offline/sync-provider";
import {
  clearOfflineData,
  registerServiceWorker,
} from "@/lib/offline/service-worker";
import { initInstallPrompt } from "@/lib/install";
import { SyncStatus } from "./sync-status";
import { NotificationBell } from "./notification-bell";
import { NavProgress } from "./nav-progress";
import {
  AlertIcon,
  AnimalsIcon,
  BreedingIcon,
  CloseIcon,
  DashboardIcon,
  HealthIcon,
  LogoutIcon,
  MenuIcon,
  MilkIcon,
  QuickAddIcon,
  RemindersIcon,
  ReportIcon,
  ExportIcon,
  SettingsIcon,
  WalletIcon,
} from "@/components/icons";

const icons = {
  "/dashboard": DashboardIcon,
  "/animals": AnimalsIcon,
  "/health": HealthIcon,
  "/breeding": BreedingIcon,
  "/milk": MilkIcon,
  "/finance": WalletIcon,
  "/reminders": RemindersIcon,
  "/quick-add": QuickAddIcon,
  "/reports": ReportIcon,
  "/export": ExportIcon,
  "/alerts": AlertIcon,
  "/settings": SettingsIcon,
} as const;

export function PanelShell({ children }: { children: ReactNode }) {
  return (
    <SyncProvider>
      <Shell>{children}</Shell>
    </SyncProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signingOutRef = useRef(false);

  const signOut = useCallback(
    async (expired = false) => {
      if (signingOutRef.current) return;
      signingOutRef.current = true;
      setSigningOut(true);
      await authApi.logout().catch(() => undefined);
      await clearOfflineData().catch(() => undefined);
      clearQueryCache();
      router.replace(expired ? "/login?expired=1" : "/login");
    },
    [router],
  );

  useEffect(() => {
    onUnauthorized(() => void signOut(true));
    void registerServiceWorker();
    initInstallPrompt();
  }, [signOut]);

  // The farm's saved language wins over the device default.
  const { data: settings } = useQuery(["settings"], () => settingsApi.get());
  useEffect(() => {
    const serverLang = settings?.settings.language;
    if (serverLang && serverLang !== lang) setLang(serverLang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.settings.language]);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (!open) {
      // Hand focus back to the menu button after the drawer closes.
      if (wasOpen.current)
        menuButtonRef.current?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    closeButtonRef.current?.focus({ preventScroll: true });
    // Lock the page behind the drawer without losing the scroll position.
    const { body } = document;
    const scrollY = window.scrollY;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      Object.assign(body.style, previous);
      window.scrollTo({ top: scrollY, behavior: "instant" });
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Swipe the drawer back toward its edge to close it; it follows the finger.
  const drag = useRef<{
    x: number;
    y: number;
    dx: number;
    t: number;
    axis: "x" | "y" | null;
  } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    if (!open) return;
    const p = e.touches[0]!;
    drag.current = {
      x: p.clientX,
      y: p.clientY,
      dx: 0,
      t: Date.now(),
      axis: null,
    };
  };
  const onTouchMove = (e: TouchEvent) => {
    const d = drag.current;
    const aside = asideRef.current;
    if (!d || !aside) return;
    const p = e.touches[0]!;
    const rawX = p.clientX - d.x;
    if (!d.axis) {
      if (Math.abs(rawX) < 8 && Math.abs(p.clientY - d.y) < 8) return;
      d.axis = Math.abs(rawX) > Math.abs(p.clientY - d.y) ? "x" : "y";
    }
    if (d.axis !== "x") return;
    const closing = document.dir === "rtl" ? 1 : -1;
    // Only follow the finger toward the closed side.
    d.dx = closing === -1 ? Math.min(0, rawX) : Math.max(0, rawX);
    aside.style.transition = "none";
    aside.style.transform = `translateX(${d.dx}px)`;
    const backdrop = aside.previousElementSibling as HTMLElement | null;
    if (backdrop)
      backdrop.style.opacity = String(1 - Math.abs(d.dx) / aside.offsetWidth);
  };
  const onTouchEnd = () => {
    const d = drag.current;
    const aside = asideRef.current;
    drag.current = null;
    if (!d || !aside || d.axis !== "x") return;
    const distance = Math.abs(d.dx);
    const fast = distance / Math.max(1, Date.now() - d.t) > 0.5;
    aside.style.transition = "";
    aside.style.transform = "";
    const backdrop = aside.previousElementSibling as HTMLElement | null;
    if (backdrop) backdrop.style.opacity = "";
    if (distance > aside.offsetWidth * 0.3 || (fast && distance > 24))
      setOpen(false);
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-dvh w-full bg-surface md:flex-row">
      <NavProgress />
      <button
        type="button"
        aria-label={t("nav.close")}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        className={`drawer-backdrop fixed inset-0 z-40 bg-primary-strong/50 backdrop-blur-[2px] md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setOpen(false)}
      />

      <aside
        ref={asideRef}
        id="admin-sidebar"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        className={`drawer print:hidden fixed inset-y-0 start-0 z-50 flex w-[min(18rem,86vw)] touch-pan-y flex-col bg-primary text-white md:sticky md:top-0 md:z-0 md:h-dvh md:w-[16.5rem] md:translate-x-0 ${
          open
            ? "drawer-open max-md:translate-x-0 max-md:shadow-[12px_0_40px_-12px_rgba(0,0,0,0.45)]"
            : "max-md:invisible max-md:-translate-x-full max-md:rtl:translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 md:px-6 md:pt-8">
          <div className="flex min-w-0 items-center gap-3">
            <LogoMark className="size-10 rounded-[0.6rem] ring-1 ring-white/20" />
            <div className="min-w-0">
              <p className="text-base leading-snug font-semibold text-white">
                {t("app.name")}
              </p>
              {settings?.settings.farmName ? (
                <p className="mt-1 text-sm text-white/60">
                  {settings.settings.farmName}
                </p>
              ) : null}
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label={t("nav.close")}
            onClick={() => setOpen(false)}
            className="inline-flex size-10 shrink-0 transition-[background-color,transform] active:scale-90 hover:bg-white/20 items-center justify-center rounded-full bg-white/10 text-white md:hidden"
          >
            <CloseIcon className="size-5" />
          </button>
        </div>

        <nav
          aria-label="Main"
          className="flex flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-3 pb-6 md:pt-4"
        >
          {panelNav.map((item, index) => {
            const Icon = icons[item.href];
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                style={{ "--i": index } as CSSProperties}
                className={`drawer-item flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.95rem] transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                  active
                    ? "bg-white font-semibold text-primary shadow-[0_6px_16px_-8px_rgba(0,0,0,0.45)]"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon
                  className={`size-5 shrink-0 ${active ? "text-secondary" : "text-mint"}`}
                />
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex w-full min-w-0 flex-1 flex-col">
        <header className="print:hidden sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-2 border-b border-line bg-paper/95 backdrop-blur px-3 sm:px-5 md:h-16 md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={t("nav.menu")}
              aria-expanded={open}
              aria-controls="admin-sidebar"
              onClick={() => setOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-white transition-transform active:scale-90 md:hidden"
            >
              <MenuIcon className="size-5" />
            </button>
            <SyncStatus />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = lang === "en" ? "ur" : "en";
                setLang(next);
                void settingsApi
                  .update({ language: next })
                  .then(() => invalidate("settings"))
                  .catch(() => undefined);
              }}
              className="inline-flex h-10 items-center rounded-full border border-line px-4 text-sm font-semibold text-primary hover:bg-mint-soft"
              aria-label="Switch language"
            >
              {lang === "en" ? "اردو" : "EN"}
            </button>
            <NotificationBell />
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signingOut}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-secondary px-3 text-sm font-semibold text-white hover:bg-secondary-strong disabled:opacity-60 sm:px-4"
            >
              <LogoutIcon className="size-5 shrink-0" />
              <span className="hidden sm:inline">{t("nav.logout")}</span>
            </button>
          </div>
        </header>

        <div
          key={pathname}
          className="page-enter flex w-full min-w-0 flex-1 flex-col pb-20 md:pb-0"
        >
          {children}
        </div>

        <nav
          aria-label="Quick"
          className="print:hidden fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {mobileNav.map((item) => {
            const Icon = icons[item.href];
            const active = isActive(item.href);
            const primary = item.href === "/quick-add";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors duration-200 ${
                  active ? "text-ink" : "text-ink/55"
                }`}
              >
                <span
                  className={`inline-flex size-8 items-center justify-center rounded-full transition-[background-color,color,transform] duration-200 group-active:scale-90 ${
                    primary
                      ? "bg-secondary text-white"
                      : active
                        ? "bg-primary text-white"
                        : ""
                  }`}
                >
                  <Icon className="size-5" />
                </span>
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
