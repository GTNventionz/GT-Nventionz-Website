import type { Metadata } from "next";
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { legalContent } from "@/content/legal";

export const metadata: Metadata = {
  title: "Privacy | GT Nventionz",
  description: "Application-data processing, retention, and contact rights.",
};

export default function PrivacyPage() {
  return (
    <LegalReviewPage
      title="Privacy"
      page={legalContent.privacyNotice}
      facts={[
        legalContent.controllerName,
        legalContent.controllerContact,
        legalContent.lawfulBasis,
        ...legalContent.processors,
        legalContent.retentionPeriod,
        legalContent.rightsContact,
        legalContent.reviewedAt,
      ]}
    />
  );
}
