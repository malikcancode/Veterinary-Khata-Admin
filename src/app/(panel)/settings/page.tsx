import type { Metadata } from "next";
import { SettingsPageView } from "@/components/modules/settings-page";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsPageView />;
}
