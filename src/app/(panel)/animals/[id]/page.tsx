import type { Metadata } from "next";
import { Suspense } from "react";
import { AnimalDetail } from "@/components/modules/animal-detail";
import { LoadingBlock } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Animal" };

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AnimalDetail id={id} />;
}

export default function Page({ params }: PageProps<"/animals/[id]">) {
  return (
    <Suspense fallback={<LoadingBlock className="flex-1" />}>
      <Loader params={params} />
    </Suspense>
  );
}
