import type { Metadata } from "next";
import { InstallGuidePage } from "@/components/modules/install-guide-page";

export const metadata: Metadata = { title: "Install the app" };

export default function Page() {
  return <InstallGuidePage />;
}
