import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/admin/auth-card";
import { SetPasswordForm } from "@/components/admin/set-password-form";

export const metadata: Metadata = { title: "Set your password" };

export default function SetPasswordPage() {
  return (
    <AuthCard
      title="Set your password"
      description="Choose the password you'll use to sign in to the shop admin. This link works once."
    >
      <Suspense>
        <SetPasswordForm />
      </Suspense>
    </AuthCard>
  );
}
