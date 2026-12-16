import type { Metadata } from "next";
import { AuthPanel } from "@/components/accounts/auth-panel";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Set a New Password",
  robots: { index: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthPanel>
      <h1 className="font-display text-3xl text-white">Set a New Password</h1>
      <ResetPasswordForm />
    </AuthPanel>
  );
}
