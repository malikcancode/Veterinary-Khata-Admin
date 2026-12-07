import type { Metadata } from "next";
import { Suspense } from "react";
import { EditAnimalView } from "@/components/animals/animal-pages";
import { LoadingBlock } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Edit animal" };

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditAnimalView id={id} />;
}

export default function Page({ params }: PageProps<"/animals/[id]/edit">) {
  return (
    <Suspense fallback={<LoadingBlock className="flex-1" />}>
      <Loader params={params} />
    </Suspense>
  );
}
