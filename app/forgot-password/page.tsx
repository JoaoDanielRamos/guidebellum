import type { Metadata } from "next";
import { AuthPanel } from "@/components/accounts/auth-panel";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Your Password",
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthPanel>
      <h1 className="font-display text-3xl text-white">Forgot Your Password</h1>
      <ForgotPasswordForm />
    </AuthPanel>
  );
}
