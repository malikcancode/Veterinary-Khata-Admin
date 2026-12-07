import { LoadingBlock } from "@/components/ui/feedback";

/** Shown inside the panel while a page's code loads. */
export default function Loading() {
  return <LoadingBlock className="min-h-[60dvh] flex-1" />;
}
