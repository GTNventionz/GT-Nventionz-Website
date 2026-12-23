import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { vi } from "vitest";
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
import { SiteShell } from "@/components/layout/site-shell";
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { audiences } from "@/content/audiences";
import { brand } from "@/content/brand";
import { founder } from "@/content/founder";
import { hasApprovedLegalContent } from "@/content/legal";
import { creationProcess } from "@/content/process";
import type { PossibilitySignal } from "@/content/possibilities";
import { applicationsEmail } from "@/content/site";
import AboutPage, { metadata as aboutMetadata } from "./about/page";
import AccessibilityPage, {
  metadata as accessibilityMetadata,
} from "./accessibility/page";
import ApplyPage, { metadata as applyMetadata } from "./apply/page";
import ForBusinessesPage, {
  metadata as businessMetadata,
} from "./for-businesses/page";
import ForFoundersPage, {
  metadata as founderMetadata,
} from "./for-founders/page";
import HowWeCreatePage, {
  metadata as processMetadata,
} from "./how-we-create/page";
import NotFound, { metadata as notFoundMetadata } from "./not-found";
import { metadata as homeMetadata } from "./page";
import PossibilitiesPage, {
  metadata as possibilitiesMetadata,
  PossibilitiesView,
} from "./possibilities/page";
import PrivacyPage, { metadata as privacyMetadata } from "./privacy/page";
import TermsPage, { metadata as termsMetadata } from "./terms/page";

const navigation = vi.hoisted(() => {
  const notFoundSentinel = { kind: "local-not-found-sentinel" };

  return {
    notFound: vi.fn((): never => {
      throw notFoundSentinel;
    }),
    notFoundSentinel,
  };
});

vi.mock("next/navigation", () => ({ notFound: navigation.notFound }));

function renderRoute(route: ReactElement) {
  return render(
    <AudiencePreferenceProvider>{route}</AudiencePreferenceProvider>,
  );
}

const verifiedPossibility = (
  slug: string,
  title: string,
): PossibilitySignal => ({
  slug,
  title,
  status: "Studio Concept",
  summary: `Verified summary for ${title}.`,
  relationship: "Created by GT Nventionz.",
  approved: true,
  verification: {
    relationshipVerified: true,
    claimsVerified: true,
    publicationAuthorised: true,
  },
});

describe("server-rendered narrative routes", () => {
  afterEach(() => {
    navigation.notFound.mockClear();
  });

  it.each([
    [ForFoundersPage, audiences.founder.headline],
    [ForBusinessesPage, audiences.business.headline],
    [HowWeCreatePage, "How We Create"],
    [AboutPage, "About GT Nventionz"],
    [PrivacyPage, "Privacy"],
    [TermsPage, "Terms"],
    [AccessibilityPage, "Accessibility"],
  ])("renders exactly one approved level-one heading", (Page, heading) => {
    renderRoute(<Page />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: heading }),
    ).toBeInTheDocument();
  });

  it("renders each narrative route from an editorial article root", () => {
    for (const Page of [
      ForFoundersPage,
      ForBusinessesPage,
      HowWeCreatePage,
      AboutPage,
      PrivacyPage,
      TermsPage,
      AccessibilityPage,
    ]) {
      const { container, unmount } = renderRoute(<Page />);
      expect(container.firstElementChild?.tagName).toBe("ARTICLE");
      unmount();
    }
  });

  it("keeps the shell as the only main landmark around an editorial route", () => {
    render(
      <SiteShell initialTheme="light">
        <ForFoundersPage />
      </SiteShell>,
    );

    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it.each([
    [
      "founder",
      ForFoundersPage,
      "/apply?audience=founder",
      audiences.founder.needs,
    ],
    [
      "business",
      ForBusinessesPage,
      "/apply?audience=business",
      audiences.business.needs,
    ],
  ] as const)(
    "renders the exact %s message, complete capabilities, and explicit CTA",
    (audience, Page, href, capabilities) => {
      renderRoute(<Page />);

      expect(
        screen.getByText(audiences[audience].message),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Apply to build with us" }),
      ).toHaveAttribute("href", href);
      for (const capability of capabilities) {
        expect(screen.getByText(capability)).toBeInTheDocument();
      }
      expect(screen.queryByText("Where we begin")).not.toBeInTheDocument();
    },
  );

  it("renders only exact process contract fields and omits every null output", () => {
    const { container } = renderRoute(<HowWeCreatePage />);

    for (const stage of creationProcess) {
      expect(screen.getByText(stage.description)).toBeInTheDocument();
    }
    expect(screen.queryByText(/^Output:/)).not.toBeInTheDocument();
    expect(container.querySelector("[data-process-output]")).toBeNull();
  });

  it("renders approved founder facts and omits null founder fields", () => {
    const { container } = renderRoute(<AboutPage />);

    expect(screen.getByText(brand.purpose)).toBeInTheDocument();
    expect(screen.getByText(founder.conviction)).toBeInTheDocument();
    expect(screen.getByText(founder.directResponsibility)).toBeInTheDocument();
    expect(screen.getByText(founder.projectSelectivity)).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(container).not.toHaveTextContent(/collaborator/i);
  });

  it.each([
    [PrivacyPage, "Privacy"],
    [TermsPage, "Terms"],
    [AccessibilityPage, "Accessibility"],
  ])(
    "shows only the exact blocked status for the unapproved %s route",
    (Page) => {
      const { container } = renderRoute(<Page />);

      expect(
        screen.getByText("This content is not approved for publication."),
      ).toBeInTheDocument();
      expect(container).not.toHaveTextContent(
        /controller|processor|jurisdiction|intellectual property|feedback contact/i,
      );
      expect(container).not.toHaveTextContent(
        "A submission is an application for review, not an implied commitment, quote, or guaranteed engagement.",
      );
    },
  );

  it("publishes an independently approved page without the aggregate legal gate", () => {
    expect(hasApprovedLegalContent()).toBe(false);

    render(
      <LegalReviewPage
        title="Privacy"
        page={{ approved: true, body: "Approved privacy body." }}
        facts={["Approved reviewed fact.", null]}
      />,
    );

    expect(screen.getByText("Approved privacy body.")).toBeInTheDocument();
    expect(screen.getByText("Approved reviewed fact.")).toBeInTheDocument();
    expect(
      screen.queryByText("This content is not approved for publication."),
    ).not.toBeInTheDocument();
  });

  it("renders the exact engagement boundary only with approved terms", () => {
    render(
      <LegalReviewPage
        title="Terms"
        page={{ approved: true, body: "Approved terms body." }}
        includeEngagementBoundary
      />,
    );

    expect(
      screen.getByText(
        "A submission is an application for review, not an implied commitment, quote, or guaranteed engagement.",
      ),
    ).toBeInTheDocument();
  });

  it("uses framework notFound control flow for the closed default route", () => {
    let thrown: unknown;

    try {
      PossibilitiesPage();
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBe(navigation.notFoundSentinel);
    expect(navigation.notFound).toHaveBeenCalledOnce();
  });

  it.each([
    ["founder", /thanks for coming as a founder/i, "Application from a founder", "I have an idea."],
    ["business", /thanks for coming as a business partner/i, "Application from a business", "I have a business."],
    ["agency", /tell us about your idea or your business/i, "Application to GT Nventionz", null],
    [undefined, /tell us about your idea or your business/i, "Application to GT Nventionz", null],
    [["founder", "business"], /tell us about your idea or your business/i, "Application to GT Nventionz", null],
  ])("greets ?audience=%s on /apply and addresses the matching draft to us", async (audience, greeting, subject, opening) => {
    const { container } = renderRoute(
      await ApplyPage({ searchParams: Promise.resolve({ audience }) }),
    );

    expect(container.firstElementChild?.tagName).toBe("ARTICLE");
    expect(
      screen.getByRole("heading", { level: 1, name: "Apply with GT Nventionz" }),
    ).toBeInTheDocument();
    expect(screen.getByText(greeting)).toBeInTheDocument();
    // The address is there to copy, for anyone without a mail app.
    expect(screen.getByText(applicationsEmail)).toBeInTheDocument();
    expect(container).not.toHaveTextContent(/backend|route|query/i);

    const draft = new URL(screen.getByRole("link", { name: "Open email draft" }).getAttribute("href")!);
    expect(draft.protocol + draft.pathname).toBe(`mailto:${applicationsEmail}`);
    expect(draft.searchParams.get("subject")).toBe(subject);
    const lines = draft.searchParams.get("body")!.split("\r\n");
    expect(lines[0]).toBe("Hello GT Nventionz,");
    expect(lines[2]).toBe(opening ?? "What I want to build or improve:");
  });

  it("renders a pure open Possibilities view from two injected verified fixtures", () => {
    const signals = [
      verifiedPossibility("first", "First verified possibility"),
      verifiedPossibility("second", "Second verified possibility"),
    ];

    render(<PossibilitiesView signals={signals} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Possibilities" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "First verified possibility",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Second verified possibility",
      }),
    ).toBeInTheDocument();
  });

  it("renders the branded not-found boundary with one factual H1", () => {
    render(<NotFound />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Return home" }),
    ).toHaveClass("min-h-11");
  });

  it("exports truthful page-specific metadata for every Task 6 route", () => {
    expect([
      homeMetadata,
      founderMetadata,
      businessMetadata,
      processMetadata,
      aboutMetadata,
      applyMetadata,
      possibilitiesMetadata,
      privacyMetadata,
      termsMetadata,
      accessibilityMetadata,
      notFoundMetadata,
    ]).toEqual([
      {
        title: "GT Nventionz",
        description: brand.purpose,
      },
      {
        title: "For Founders | GT Nventionz",
        description: audiences.founder.message,
      },
      {
        title: "For Businesses | GT Nventionz",
        description: audiences.business.message,
      },
      {
        title: "How We Create | GT Nventionz",
        description:
          "Five-stage creation process, collaboration model, deliverables, and expectations.",
      },
      {
        title: "About GT Nventionz",
        description: brand.purpose,
      },
      {
        title: "Apply | GT Nventionz",
        description:
          "Tell GT Nventionz about your idea or your business, and apply to build with us by email.",
      },
      {
        title: "Possibilities | GT Nventionz",
        description:
          "Curated, honestly labelled concepts, prototypes, work in development, and future verified client work.",
      },
      {
        title: "Privacy | GT Nventionz",
        description:
          "Application-data processing, retention, and contact rights.",
      },
      {
        title: "Terms | GT Nventionz",
        description: "Website and engagement boundaries.",
      },
      {
        title: "Accessibility | GT Nventionz",
        description: "Accessibility intent and feedback route.",
      },
      {
        title: "Page not found | GT Nventionz",
        description:
          "Preserves the brand experience while returning visitors to useful routes.",
      },
    ]);
  });
});
