import type { Metadata } from "next";
import { BreedingPage } from "@/components/modules/breeding-page";

export const metadata: Metadata = { title: "Breeding" };

export default function Page() {
  return <BreedingPage />;
}
