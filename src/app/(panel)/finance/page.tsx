import type { Metadata } from "next";
import { FinancePage } from "@/components/modules/finance-page";

export const metadata: Metadata = { title: "Income & expenses" };

export default function Page() {
  return <FinancePage />;
}
