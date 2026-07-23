export type LegalReviewStatus = "unapproved" | "approved";

export interface LegalPage {
  approved: boolean;
  body: string | null;
}

export interface LegalContent {
  reviewStatus: LegalReviewStatus;
  controllerName: string | null;
  controllerContact: string | null;
  lawfulBasis: string | null;
  processors: readonly string[];
  retentionPeriod: string | null;
  rightsContact: string | null;
  accessibilityContact: string | null;
  reviewedAt: string | null;
  privacyNotice: LegalPage;
  terms: LegalPage;
  accessibilityStatement: LegalPage;
}

export const legalContent: LegalContent = {
  reviewStatus: "unapproved",
  controllerName: null,
  controllerContact: null,
  lawfulBasis: null,
  processors: [],
  retentionPeriod: null,
  rightsContact: null,
  accessibilityContact: null,
  reviewedAt: null,
  privacyNotice: { approved: false, body: null },
  terms: { approved: false, body: null },
  accessibilityStatement: { approved: false, body: null },
};

function isNonBlankString(value: string | null): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isApprovedPage(page: LegalPage): boolean {
  return page.approved === true && isNonBlankString(page.body);
}

export function hasApprovedLegalContent(
  content: LegalContent = legalContent,
): boolean {
  return (
    content.reviewStatus === "approved" &&
    isNonBlankString(content.controllerName) &&
    isNonBlankString(content.controllerContact) &&
    isNonBlankString(content.lawfulBasis) &&
    content.processors.length > 0 &&
    content.processors.every((processor) => isNonBlankString(processor)) &&
    isNonBlankString(content.retentionPeriod) &&
    isNonBlankString(content.rightsContact) &&
    isNonBlankString(content.accessibilityContact) &&
    isNonBlankString(content.reviewedAt) &&
    isApprovedPage(content.privacyNotice) &&
    isApprovedPage(content.terms) &&
    isApprovedPage(content.accessibilityStatement)
  );
}
