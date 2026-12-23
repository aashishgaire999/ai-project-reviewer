import type { Metadata } from "next";
import { CONTACT_URL, LegalPage, TextLink } from "@/components/legal-page";
import { BRAND } from "@/lib/brand";
import { OPT_OUT_FILE } from "@/lib/optout-file";

export const metadata: Metadata = { title: `Privacy · ${BRAND}` };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="23 December 2026"
      sections={[
        {
          heading: "What you send",
          body: (
            <p>
              The address of a public GitHub repository or website, and optionally a short description and your own Gemini API key. {BRAND} has no accounts and sets no cookies.
            </p>
          ),
        },
        {
          heading: "Who it goes to",
          body: (
            <>
              <p>
                To write a review, the server reads the public repository from GitHub or visits the website, then sends that content and your description to Google&apos;s Gemini API. If the Gemini key in use is on Google&apos;s free tier, Google may use
                what is sent to improve its products and people at Google may read it. See{" "}
                <TextLink href="https://ai.google.dev/gemini-api/terms">Google&apos;s Gemini API terms</TextLink>. Don&apos;t send anything confidential.
              </p>
              <p>The site runs on Vercel, which keeps server logs of requests and errors. Saved reviews are kept in a Redis database.</p>
            </>
          ),
        },
        {
          heading: "What is kept",
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>Finished reviews, for up to 90 days after they were last saved. A review can quote file names and details from the project.</li>
              <li>Every saved review has a page at an address made from the project&apos;s name. Unticking &quot;List on the public board&quot; keeps it off the board, but anyone who knows or guesses the address can still open it.</li>
              <li>Your IP address, for about an hour, to limit how many reviews one visitor can run.</li>
              <li>Your Gemini key is used for that one review and is not saved.</li>
            </ul>
          ),
        },
        {
          heading: "Removing a review",
          body: (
            <p>
              If you own the project, add <code className="font-mono">{OPT_OUT_FILE}</code> to it and use &quot;Remove this review&quot; on its page. If you can&apos;t do that, or have another privacy question,{" "}
              <TextLink href={CONTACT_URL}>open an issue on GitHub</TextLink>. Issues are public, so leave personal details out.
            </p>
          ),
        },
      ]}
    />
  );
}
