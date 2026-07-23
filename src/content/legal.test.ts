import {
  hasApprovedLegalContent,
  legalContent,
  type LegalContent,
} from "./legal";

function completeLegalContent(): LegalContent {
  return {
    reviewStatus: "approved",
    controllerName: "Approved controller name",
    controllerContact: "Approved controller contact",
    lawfulBasis: "Approved lawful basis",
    processors: ["Approved processor"],
    retentionPeriod: "Approved retention period",
    rightsContact: "Approved rights contact",
    accessibilityContact: "Approved accessibility contact",
    reviewedAt: "2026-07-23",
    privacyNotice: {
      approved: true,
      body: "Approved privacy notice.",
    },
    terms: {
      approved: true,
      body: "Approved terms.",
    },
    accessibilityStatement: {
      approved: true,
      body: "Approved accessibility statement.",
    },
  };
}

describe("legal content review gate", () => {
  it("keeps every launch fact and page explicitly blocked by default", () => {
    expect(legalContent).toEqual({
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
    });
    expect(hasApprovedLegalContent()).toBe(false);
  });

  it("approves only a complete independently reviewed legal contract", () => {
    expect(hasApprovedLegalContent(completeLegalContent())).toBe(true);
  });

  it.each([
    "controllerName",
    "controllerContact",
    "lawfulBasis",
    "retentionPeriod",
    "rightsContact",
    "accessibilityContact",
    "reviewedAt",
  ] as const)("rejects a missing or blank %s", (field) => {
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        [field]: null,
      }),
    ).toBe(false);
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        [field]: " \n\t ",
      }),
    ).toBe(false);
  });

  it("rejects an unapproved review status", () => {
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        reviewStatus: "unapproved",
      }),
    ).toBe(false);
  });

  it("rejects missing and blank processor names", () => {
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        processors: [],
      }),
    ).toBe(false);
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        processors: ["Approved processor", " \t "],
      }),
    ).toBe(false);
  });

  it.each([
    "privacyNotice",
    "terms",
    "accessibilityStatement",
  ] as const)("requires independent approval and a non-blank %s body", (page) => {
    const reviewedPage = completeLegalContent()[page];

    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        [page]: { ...reviewedPage, approved: false },
      }),
    ).toBe(false);
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        [page]: { ...reviewedPage, body: null },
      }),
    ).toBe(false);
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        [page]: { ...reviewedPage, body: " \n " },
      }),
    ).toBe(false);
  });

  it("does not let complete privacy facts approve missing terms or accessibility copy", () => {
    expect(
      hasApprovedLegalContent({
        ...completeLegalContent(),
        terms: { approved: false, body: null },
        accessibilityStatement: { approved: false, body: null },
      }),
    ).toBe(false);
  });
});
