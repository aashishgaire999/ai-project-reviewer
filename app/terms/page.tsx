import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_URL, LegalPage, TextLink } from "@/components/legal-page";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: `Terms · ${BRAND}` };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      updated="23 December 2026"
      sections={[
        {
          heading: "What this is",
          body: (
            <p>
              {BRAND} writes automated reviews of public code and websites using an AI model. A review and its score are an opinion produced by software. They can be wrong or incomplete, and are not a certification or a security audit.
            </p>
          ),
        },
        {
          heading: "Using it",
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>Only submit public projects, and nothing confidential.</li>
              <li>Don&apos;t use a score as the only basis for hiring, grading or other decisions about a person.</li>
              <li>Don&apos;t use the site to harass anyone, to get around its limits, or to disrupt it.</li>
              <li>If you use your own Gemini key, Google&apos;s terms for that key also apply.</li>
            </ul>
          ),
        },
        {
          heading: "Your project",
          body: (
            <p>
              Anyone can review a public project. Its owner can have the review removed, as described on the <Link href="/privacy" className="text-[var(--accent)] hover:underline">privacy page</Link>.
            </p>
          ),
        },
        {
          heading: "No guarantees",
          body: <p>The site is provided as it is, free of charge. It may change, make mistakes or stop at any time. As far as the law allows, its maker is not liable for losses from using it or relying on a review.</p>,
        },
        {
          heading: "Questions",
          body: (
            <p>
              <TextLink href={CONTACT_URL}>Open an issue on GitHub</TextLink>.
            </p>
          ),
        },
      ]}
    />
  );
}
