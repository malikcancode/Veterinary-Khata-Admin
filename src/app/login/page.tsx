import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { LoginHeroCompact, LoginHeroPanel } from "@/components/auth/login-hero";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="min-h-dvh bg-ground lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <LoginHeroPanel />
      <div className="flex flex-col">
        <LoginHeroCompact />
        <div className="flex flex-1 items-start justify-center px-4 pt-4 pb-8 sm:px-8 lg:items-center lg:py-12">
          <div className="w-full max-w-md">
            <Suspense fallback={null}>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}
