import type { Metadata } from "next";
import { AuthPanel } from "@/components/accounts/auth-panel";
import { servicesSetUp } from "@/lib/server/env";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Create an Account",
  description: "Create a free Guidebellum account.",
};

export default function SignUpPage() {
  return (
    <AuthPanel>
      <h1 className="font-display text-3xl text-white">Create an Account</h1>
      <p className="mt-2 text-xl">It&apos;s free.</p>
      <SignUpForm providers={servicesSetUp()} />
    </AuthPanel>
  );
}
