import type { Metadata } from "next";
import { RemindersPage } from "@/components/modules/reminders-page";

export const metadata: Metadata = { title: "Reminders" };

export default function Page() {
  return <RemindersPage />;
}
