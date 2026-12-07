"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError, authApi, errorMessage, NetworkError } from "@/api";
import { useI18n } from "@/lib/i18n/provider";
import { Spinner } from "@/components/ui/button";

export function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  // A signed-out session is information, not a mistake by the user.
  const expired = Boolean(params.get("expired")) && !error;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMissing(false);
    if (!email.trim() || !password) {
      setMissing(true);
      setError("Enter your email and password.");
      return;
    }
    setPending(true);
    try {
      await authApi.login(email.trim(), password);
      const next = params.get("next");
      router.replace(
        next && next.startsWith("/") && !next.startsWith("//")
          ? next
          : "/dashboard",
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof NetworkError
          ? t("login.offline")
          : err instanceof ApiError
            ? err.message
            : errorMessage(err),
      );
      setPending(false);
    }
  }

  const field =
    "peer h-12 w-full rounded-2xl border border-line bg-surface ps-11 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-secondary focus:bg-paper focus:ring-4 focus:ring-mint/40 aria-[invalid=true]:border-danger";
  const icon =
    "pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted transition-colors peer-focus:text-secondary";

  return (
    <form
      onSubmit={onSubmit}
      className="surface-card flex w-full min-w-0 flex-col rounded-[1.5rem] p-5 sm:p-7"
      noValidate
    >
      <span className="h-1 w-10 rounded-full bg-accent" aria-hidden="true" />
      <h1 className="mt-4 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-primary sm:text-[2rem]">
        {t("login.title")}
      </h1>
      <p className="mt-1.5 text-sm leading-6 text-ink/70">
        {t("login.welcome")}
      </p>

      <label
        className="mt-6 mb-1.5 text-sm font-semibold text-ink"
        htmlFor="email"
      >
        {t("login.email")}
      </label>
      <div className="relative">
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          enterKeyHint="next"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          spellCheck={false}
          placeholder="name@farm.com"
          aria-invalid={missing && !email.trim()}
          className={`${field} pe-4`}
        />
        <MailIcon className={icon} />
      </div>

      <label
        className="mt-4 mb-1.5 text-sm font-semibold text-ink"
        htmlFor="password"
      >
        {t("login.password")}
      </label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          enterKeyHint="go"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          aria-invalid={missing && !password}
          className={`${field} pe-12`}
        />
        <LockIcon className={icon} />
        <button
          type="button"
          className="absolute end-1 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:bg-mint-soft hover:text-secondary"
          aria-label={showPassword ? t("login.hide") : t("login.show")}
          aria-pressed={showPassword}
          onClick={() => setShowPassword((current) => !current)}
        >
          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-danger-soft px-3.5 py-2.5 text-sm leading-5 font-medium text-danger"
        >
          {error}
        </p>
      ) : expired ? (
        <p
          role="status"
          className="mt-4 rounded-2xl bg-mint-soft px-3.5 py-2.5 text-sm leading-5 font-medium text-primary"
        >
          {t("login.expired")}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-secondary text-base font-semibold text-white shadow-[0_1px_2px_rgba(11,43,46,0.12),0_10px_20px_-10px_rgba(19,135,124,0.7)] transition-[background-color,transform] duration-150 hover:bg-secondary-strong active:translate-y-px disabled:cursor-progress disabled:opacity-80"
      >
        {pending ? <Spinner /> : null}
        {pending ? t("login.submitting") : t("login.submit")}
      </button>
    </form>
  );
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect
        x="3"
        y="5.5"
        width="18"
        height="13"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="m4 7.5 8 5.5 8-5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect
        x="4.5"
        y="10.5"
        width="15"
        height="10"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8 10.5V8a4 4 0 0 1 8 0v2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      <path
        d="M2.5 12S6.2 6.5 12 6.5 21.5 12 21.5 12 17.8 17.5 12 17.5 2.5 12 2.5 12Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <circle
        cx="12"
        cy="12"
        r="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      <path
        d="M3 4.5 20 19.5M9.2 9.4A3 3 0 0 0 14.6 14.8M6.1 7.2C4.1 8.6 2.5 12 2.5 12S6.2 17.5 12 17.5c1.5 0 2.8-.4 4-.9M10.2 6.7C10.8 6.6 11.4 6.5 12 6.5c5.8 0 9.5 5.5 9.5 5.5s-.7 1.1-1.9 2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
