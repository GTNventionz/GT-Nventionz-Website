import type { ReactNode } from "react";
import type { LegalPage } from "@/content/legal";
import { EditorialPage } from "./editorial-page";

const BLOCKED_STATUS = "This content is not approved for publication.";
const ENGAGEMENT_BOUNDARY =
  "A submission is an application for review, not an implied commitment, quote, or guaranteed engagement.";

interface LegalReviewPageProps {
  title: "Privacy" | "Terms" | "Accessibility";
  page: LegalPage;
  facts?: readonly (string | null)[];
  includeEngagementBoundary?: boolean;
}

function isReviewedFact(value: string | null): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function LegalReviewPage({
  title,
  page,
  facts = [],
  includeEngagementBoundary = false,
}: LegalReviewPageProps) {
  const approvedBody =
    page.approved && page.body?.trim() ? page.body : null;
  let approvedDetails: ReactNode = null;

  if (approvedBody) {
    approvedDetails = (
      <>
        {facts.filter(isReviewedFact).map((fact) => (
          <p key={fact}>{fact}</p>
        ))}
        {includeEngagementBoundary ? <p>{ENGAGEMENT_BOUNDARY}</p> : null}
      </>
    );
  }

  return (
    <EditorialPage
      title={title}
      introduction={approvedBody ?? BLOCKED_STATUS}
    >
      {approvedDetails}
    </EditorialPage>
  );
}
