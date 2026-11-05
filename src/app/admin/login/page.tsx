import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/admin/auth-card";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthCard title="Sign in" description="For Coral Technologies staff. Accounts are created by the shop owner.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
