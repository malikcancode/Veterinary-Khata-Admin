import type { Metadata } from "next";
import { AlertRulesPage } from "@/components/modules/alert-rules-page";

export const metadata: Metadata = { title: "Reminder & milk alerts" };

export default function Page() {
  return <AlertRulesPage />;
}
