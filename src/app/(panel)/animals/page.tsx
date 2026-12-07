import type { Metadata } from "next";
import { Suspense } from "react";
import { AnimalsPage } from "@/components/modules/animals-page";
import { LoadingBlock } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Animals" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock className="flex-1" />}>
      <AnimalsPage />
    </Suspense>
  );
}
