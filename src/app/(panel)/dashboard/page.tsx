import type { Metadata } from "next";
import { FarmDashboard } from "@/components/dashboard/farm-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <main className="flex flex-1 flex-col bg-surface px-4 py-5 sm:px-8 sm:py-9">
      <FarmDashboard />
    </main>
  );
}
