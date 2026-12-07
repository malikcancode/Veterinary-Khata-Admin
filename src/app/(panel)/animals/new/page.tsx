import type { Metadata } from "next";
import { Suspense } from "react";
import { NewAnimalView } from "@/components/animals/animal-pages";
import { LoadingBlock } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "New animal" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock className="flex-1" />}>
      <NewAnimalView />
    </Suspense>
  );
}
