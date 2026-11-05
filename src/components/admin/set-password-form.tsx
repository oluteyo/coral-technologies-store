"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { buttonClasses } from "@/components/ui/button";

export function SetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  if (!token) {
    return (
      <p className="text-sm text-ink-muted">
        This link is incomplete. Ask the shop owner for a new password link.
      </p>
    );
  }

  if (done) {
    return (
      <div className="space-y-4">
        <p className="flex items-center gap-2 font-semibold text-whatsapp">
          <CheckCircle2 className="size-5" aria-hidden="true" /> Password set
        </p>
        <Link href="/admin/login" className={buttonClasses("primary", "lg", "w-full")}>
          Go to sign in
        </Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < 10) return setError("Use at least 10 characters.");
    if (password.length > 128) return setError("Use 128 characters or fewer.");
    if (password !== confirm) return setError("The two passwords don't match.");

    setPending(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    setPending(false);
    if (error) {
      setError(
        error.status === 429
          ? "Too many attempts. Wait a few minutes, then try again."
          : "This link has expired or was already used. Ask the shop owner for a new one.",
      );
      return;
    }
    setDone(true);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-ink">
          New password
        </label>
        <p id="password-hint" className="mt-0.5 text-xs text-ink-subtle">
          At least 10 characters. A short sentence is easy to remember and hard to guess.
        </p>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          aria-describedby="password-hint"
          required
          minLength={10}
          maxLength={128}
          className="mt-1.5 h-11 w-full rounded-lg border border-line px-3 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
        />
      </div>
      <div>
        <label htmlFor="confirm" className="block text-sm font-medium text-ink">
          Type it again
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          className="mt-1.5 h-11 w-full rounded-lg border border-line px-3 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
        />
      </div>
      {error ? (
        <p role="alert" className="rounded-lg bg-brand-red-soft px-3 py-2 text-sm text-brand-red">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={buttonClasses("primary", "lg", "w-full")}>
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null}
        Set password
      </button>
    </form>
  );
}
