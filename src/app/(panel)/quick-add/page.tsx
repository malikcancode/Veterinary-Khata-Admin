import type { Metadata } from "next";
import { Suspense } from "react";
import { QuickAddPage } from "@/components/modules/quick-add-page";
import { LoadingBlock } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Quick add" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock className="flex-1" />}>
      <QuickAddPage />
    </Suspense>
  );
}
