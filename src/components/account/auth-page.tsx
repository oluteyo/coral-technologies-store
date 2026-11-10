import Link from "next/link";
import { Heart, Package, ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/container";
import { AuthForm } from "./auth-form";

/** Layout for the sign-in and register pages. */
export function AuthPage({ mode }: { mode: "login" | "register" }) {
  return (
    <Container className="grid gap-10 py-10 sm:py-14 lg:grid-cols-[1fr_26rem] lg:gap-16">
      <div className="order-2 lg:order-1">
        <h2 className="font-wide text-xl font-extrabold text-brand-navy-deep">Why have an account?</h2>
        <ul className="mt-5 space-y-4 text-ink-muted">
          <li className="flex gap-3">
            <Package className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
            See your orders and their status in one place.
          </li>
          <li className="flex gap-3">
            <Heart className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
            Keep your wishlist on every device.
          </li>
          <li className="flex gap-3">
            <ShieldCheck className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
            Save delivery addresses for a quicker checkout.
          </li>
        </ul>
        <p className="mt-6 text-sm text-ink-muted">
          An account is optional: you can always{" "}
          <Link href="/cart" className="font-semibold text-brand-blue hover:underline">
            order as a guest
          </Link>
          .
        </p>
      </div>
      <div className="order-1 rounded-2xl border border-line p-6 sm:p-8 lg:order-2">
        <h1 className="font-wide text-2xl font-extrabold text-brand-navy-deep">{mode === "login" ? "Sign in" : "Create your account"}</h1>
        <div className="mt-6">
          <AuthForm mode={mode} />
        </div>
      </div>
    </Container>
  );
}
