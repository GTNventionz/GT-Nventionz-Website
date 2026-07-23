import {
  POSSIBILITY_STATUSES,
  canPublishPossibilities,
  isPossibilityStatus,
  isPublishablePossibility,
  possibilitySignals,
  type PossibilitySignal,
} from "./possibilities";

const verifiedConcept = (slug: string): PossibilitySignal => ({
  slug,
  title: `Title ${slug}`,
  status: "Studio Concept",
  summary: "A verified studio concept.",
  relationship: "Created by GT Nventionz.",
  approved: true,
  verification: {
    relationshipVerified: true,
    claimsVerified: true,
    publicationAuthorised: true,
  },
});

describe("Possibility Signal gates", () => {
  it("recognises only the four approved runtime statuses", () => {
    expect(POSSIBILITY_STATUSES).toEqual([
      "Studio Concept",
      "Prototype",
      "In Development",
      "Client Work",
    ]);
    for (const status of POSSIBILITY_STATUSES) {
      expect(isPossibilityStatus(status)).toBe(true);
    }
    expect(isPossibilityStatus("Case Study")).toBe(false);
    expect(isPossibilityStatus(null)).toBe(false);
  });

  it("rejects an unrecognised runtime status", () => {
    const signal = {
      ...verifiedConcept("invalid-status"),
      status: "Case Study",
    } as unknown as PossibilitySignal;

    expect(isPublishablePossibility(signal)).toBe(false);
  });

  it.each([null, undefined, "signal", 42, {}])(
    "safely rejects non-signal runtime input %s",
    (value) => {
      expect(isPublishablePossibility(value)).toBe(false);
    },
  );

  it.each(["slug", "title", "summary", "relationship"] as const)(
    "rejects a whitespace-only %s",
    (field) => {
      expect(
        isPublishablePossibility({
          ...verifiedConcept("blank-field"),
          [field]: " \n\t ",
        }),
      ).toBe(false);
    },
  );

  it.each([
    "relationshipVerified",
    "claimsVerified",
    "publicationAuthorised",
  ] as const)("rejects a false %s flag", (field) => {
    const signal = verifiedConcept("false-verification");

    expect(
      isPublishablePossibility({
        ...signal,
        verification: {
          ...signal.verification,
          [field]: false,
        },
      }),
    ).toBe(false);
  });

  it.each([
    "relationshipVerified",
    "claimsVerified",
    "publicationAuthorised",
  ] as const)("rejects a missing %s flag at runtime", (field) => {
    const signal = verifiedConcept("missing-verification");
    const verification = { ...signal.verification };
    delete (verification as Partial<typeof verification>)[field];

    expect(
      isPublishablePossibility({
        ...signal,
        verification,
      } as PossibilitySignal),
    ).toBe(false);
  });

  it("rejects an entry that lacks approval", () => {
    expect(
      isPublishablePossibility({
        ...verifiedConcept("unapproved"),
        approved: false,
      }),
    ).toBe(false);
  });

  it("requires two verified entries before enabling the route", () => {
    expect(canPublishPossibilities([verifiedConcept("one")])).toBe(false);
    expect(
      canPublishPossibilities([
        verifiedConcept("one"),
        {
          ...verifiedConcept("two"),
          verification: {
            relationshipVerified: true,
            claimsVerified: false,
            publicationAuthorised: true,
          },
        },
      ]),
    ).toBe(false);
    expect(
      canPublishPossibilities([
        verifiedConcept("one"),
        verifiedConcept("two"),
      ]),
    ).toBe(true);
  });

  it("counts only distinct trimmed slugs", () => {
    expect(
      canPublishPossibilities([
        verifiedConcept("same-slug"),
        verifiedConcept(" SAME-SLUG "),
      ]),
    ).toBe(false);
  });

  it("ships empty and keeps the default route gate closed", () => {
    expect(possibilitySignals).toEqual([]);
    expect(canPublishPossibilities()).toBe(false);
  });
});
