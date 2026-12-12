import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm, ContactFormByAddress } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Write to Guidebellum: a mistake in the guide, an idea, a question, or a request for the Verified badge.",
};

/**
 * The way to reach the site. The page is the same for everyone: the form
 * reads what the address asks for, and who is signed in, in the browser.
 */
export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl py-4">
      <h1 className="font-display text-3xl text-white">Contact</h1>
      <Suspense fallback={<ContactForm asked="other" />}>
        <ContactFormByAddress />
      </Suspense>
    </div>
  );
}
