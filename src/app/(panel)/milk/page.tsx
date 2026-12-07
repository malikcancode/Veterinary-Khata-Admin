import type { Metadata } from "next";
import { Suspense } from "react";
import { MilkPage } from "@/components/modules/milk-page";
import { LoadingBlock } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Milk" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock className="flex-1" />}>
      <MilkPage />
    </Suspense>
  );
}
