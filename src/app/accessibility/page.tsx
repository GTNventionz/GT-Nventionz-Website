import type { Metadata } from "next";
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { legalContent } from "@/content/legal";

export const metadata: Metadata = {
  title: "Accessibility | GT Nventionz",
  description: "Accessibility intent and feedback route.",
};

export default function AccessibilityPage() {
  return (
    <LegalReviewPage
      title="Accessibility"
      page={legalContent.accessibilityStatement}
      facts={[legalContent.accessibilityContact, legalContent.reviewedAt]}
    />
  );
}
