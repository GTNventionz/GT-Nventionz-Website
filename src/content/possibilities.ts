export const POSSIBILITY_STATUSES = [
  "Studio Concept",
  "Prototype",
  "In Development",
  "Client Work",
] as const;

export type PossibilityStatus = (typeof POSSIBILITY_STATUSES)[number];

export interface PossibilityVerification {
  relationshipVerified: boolean;
  claimsVerified: boolean;
  publicationAuthorised: boolean;
}

export interface PossibilitySignal {
  slug: string;
  title: string;
  status: PossibilityStatus;
  summary: string;
  relationship: string;
  approved: boolean;
  verification: PossibilityVerification;
}

export const possibilitySignals: readonly PossibilitySignal[] = [];

export function isPossibilityStatus(
  value: unknown,
): value is PossibilityStatus {
  return (
    typeof value === "string" &&
    POSSIBILITY_STATUSES.some((status) => status === value)
  );
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isPublishablePossibility(
  value: unknown,
): boolean {
  if (typeof value !== "object" || value === null) return false;

  const signal = value as Partial<PossibilitySignal>;
  const verification = signal.verification;

  return (
    signal.approved === true &&
    isPossibilityStatus(signal.status) &&
    isNonBlankString(signal.slug) &&
    isNonBlankString(signal.title) &&
    isNonBlankString(signal.summary) &&
    isNonBlankString(signal.relationship) &&
    verification?.relationshipVerified === true &&
    verification.claimsVerified === true &&
    verification.publicationAuthorised === true
  );
}

export function canPublishPossibilities(
  signals: readonly PossibilitySignal[] = possibilitySignals,
): boolean {
  const slugs = new Set(
    signals
      .filter(isPublishablePossibility)
      .map((signal) => signal.slug.trim().toLowerCase()),
  );

  return slugs.size >= 2;
}
