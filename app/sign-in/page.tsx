import type { Metadata } from "next";
import { AuthPanel } from "@/components/auth-panel";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Guidebellum account.",
};

export default function SignInPage() {
  return (
    <AuthPanel>
      <h1 className="font-display text-3xl text-white">Sign In</h1>
      <SignInForm />
    </AuthPanel>
  );
}
