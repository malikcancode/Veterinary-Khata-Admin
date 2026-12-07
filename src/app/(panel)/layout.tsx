import { Suspense } from "react";
import { PanelShell } from "@/components/layout/panel-shell";
import { LoadingBlock } from "@/components/ui/feedback";

function PanelFallback() {
  return (
    <div className="flex min-h-dvh w-full bg-surface md:flex-row">
      <aside className="hidden w-[16.5rem] shrink-0 bg-primary md:block" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-14 border-b border-neutral/10 bg-paper md:h-16" />
        <div className="flex flex-1 items-center justify-center bg-surface">
          <LoadingBlock />
        </div>
      </div>
    </div>
  );
}

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <PanelShell>{children}</PanelShell>
    </Suspense>
  );
}
