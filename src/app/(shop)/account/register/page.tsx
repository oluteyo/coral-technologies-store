import type { Metadata } from "next";
import { AuthPage } from "@/components/account/auth-page";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function Page() {
  return <AuthPage mode="register" />;
}
