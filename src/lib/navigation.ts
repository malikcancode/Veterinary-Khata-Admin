import type { MessageKey } from "@/lib/i18n/en";

type NavItem = {
  href:
    | "/dashboard"
    | "/animals"
    | "/health"
    | "/breeding"
    | "/milk"
    | "/finance"
    | "/reminders"
    | "/quick-add"
    | "/reports"
    | "/export"
    | "/alerts"
    | "/settings";
  labelKey: MessageKey;
};

export const panelNav: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard" },
  { href: "/animals", labelKey: "nav.animals" },
  { href: "/quick-add", labelKey: "nav.quickAdd" },
  { href: "/milk", labelKey: "nav.milk" },
  { href: "/finance", labelKey: "nav.finance" },
  { href: "/reminders", labelKey: "nav.reminders" },
  { href: "/health", labelKey: "nav.health" },
  { href: "/breeding", labelKey: "nav.breeding" },
  { href: "/reports", labelKey: "nav.reports" },
  { href: "/export", labelKey: "nav.export" },
  { href: "/alerts", labelKey: "nav.alerts" },
  { href: "/settings", labelKey: "nav.settings" },
];

export const mobileNav: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard" },
  { href: "/animals", labelKey: "nav.animals" },
  { href: "/quick-add", labelKey: "nav.quickAdd" },
  { href: "/milk", labelKey: "nav.milk" },
  { href: "/reminders", labelKey: "nav.reminders" },
];
