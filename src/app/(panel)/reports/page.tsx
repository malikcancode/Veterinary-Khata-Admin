import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportsPage } from "@/components/modules/reports-page";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ReportsPage />
    </Suspense>
  );
}
