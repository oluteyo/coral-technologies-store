"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ACCOUNT_CHANGED } from "@/components/wishlist/wishlist-sync";
import { customerAuthClient } from "@/lib/customer-auth/client";

/** Only addresses on this site, never "//other-site". */
const safeNext = (next: string | undefined) => (next && /^\/(?![/\\])/.test(next) && !next.startsWith("/admin") ? next : "/account");

/** Customer sign-in or registration. Staff sign in at /admin/login instead. */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const register = mode === "register";

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const name = String(f.get("name") ?? "").trim();
    if (register) {
      if (name.length < 2) return setError("Enter your name.");
      if (password.length < 8) return setError("Use a password of at least 8 characters.");
      if (password !== String(f.get("confirm") ?? "")) return setError("The two passwords don't match.");
    }
    setBusy(true);
    setError(null);
    const res = register
      ? await customerAuthClient.signUp.email({ name, email, password })
      : await customerAuthClient.signIn.email({ email, password });
    if (res.error) {
      setBusy(false);
      const code = res.error.code ?? "";
      setError(
        res.error.status === 429
          ? "Too many attempts. Please wait a few minutes and try again."
          : register
            ? /EXISTS|ALREADY/i.test(code)
              ? "An account with this email already exists. Sign in instead."
              : res.error.message || "We couldn't create your account. Check your details and try again."
            : "Email or password is incorrect.",
      );
      return;
    }
    window.dispatchEvent(new Event(ACCOUNT_CHANGED));
    // Read at submit time, so the form never has to wait for the address to render.
    router.replace(safeNext(new URLSearchParams(window.location.search).get("next") ?? undefined));
    router.refresh();
  };

  const input = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20";

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4" noValidate>
      {register ? (
        <label className="block text-sm font-medium text-ink">
          Your name
          <input name="name" autoComplete="name" required maxLength={100} className={`${input} mt-1.5`} />
        </label>
      ) : null}
      <label className="block text-sm font-medium text-ink">
        Email address
        <input name="email" type="email" autoComplete="email" required maxLength={254} className={`${input} mt-1.5`} />
      </label>
      <label className="block text-sm font-medium text-ink">
        Password
        <input
          name="password"
          type="password"
          autoComplete={register ? "new-password" : "current-password"}
          required
          minLength={register ? 8 : undefined}
          maxLength={128}
          className={`${input} mt-1.5`}
        />
        {register ? <span className="mt-1 block text-xs font-normal text-ink-subtle">At least 8 characters.</span> : null}
      </label>
      {register ? (
        <label className="block text-sm font-medium text-ink">
          Confirm password
          <input name="confirm" type="password" autoComplete="new-password" required maxLength={128} className={`${input} mt-1.5`} />
        </label>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-lg bg-brand-red-soft px-3 py-2.5 text-sm text-brand-red">
          {error}
        </p>
      ) : null}

      <button type="submit" disabled={busy} className={buttonClasses("dark", "lg", "w-full")}>
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null}
        {register ? "Create account" : "Sign in"}
      </button>

      <p className="text-center text-sm text-ink-muted">
        {register ? "Already have an account? " : "New to Coral Technologies? "}
        <Suspense fallback={<SwitchLink register={register} />}>
          <SwitchLinkWithNext register={register} />
        </Suspense>
      </p>
    </form>
  );
}

function SwitchLinkWithNext({ register }: { register: boolean }) {
  return <SwitchLink register={register} next={useSearchParams().get("next") ?? undefined} />;
}

function SwitchLink({ register, next }: { register: boolean; next?: string }) {
  return (
    <Link
      href={`/account/${register ? "login" : "register"}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
      className="font-semibold text-brand-blue hover:underline"
    >
      {register ? "Sign in" : "Create an account"}
    </Link>
  );
}
