import type { Metadata } from "next";
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { legalContent } from "@/content/legal";

export const metadata: Metadata = {
  title: "Terms | GT Nventionz",
  description: "Website and engagement boundaries.",
};

export default function TermsPage() {
  return (
    <LegalReviewPage
      title="Terms"
      page={legalContent.terms}
      facts={[legalContent.reviewedAt]}
      includeEngagementBoundary
    />
  );
}
