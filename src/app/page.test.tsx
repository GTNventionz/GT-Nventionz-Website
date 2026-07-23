import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
import { HomepageSections } from "@/components/home/homepage-sections";
import { SiteShell } from "@/components/layout/site-shell";
import { audiences } from "@/content/audiences";
import { brand } from "@/content/brand";
import { founder } from "@/content/founder";
import { outcomes } from "@/content/outcomes";
import type { PossibilitySignal } from "@/content/possibilities";
import { creationProcess } from "@/content/process";
import { AUDIENCE_SESSION_KEY } from "@/lib/audience";
import HomePage from "./page";

const verifiedConcept: PossibilitySignal = {
  slug: "directed-possibility",
  title: "Directed Possibility",
  status: "Studio Concept",
  summary: "A verified exploration of one possible digital direction.",
  relationship: "Created by GT Nventionz as a studio concept.",
  approved: true,
  verification: {
    relationshipVerified: true,
    claimsVerified: true,
    publicationAuthorised: true,
  },
};

function renderHomepage(signals: readonly PossibilitySignal[] = []) {
  return render(
    <AudiencePreferenceProvider>
      <HomepageSections signals={signals} />
    </AudiencePreferenceProvider>,
  );
}

function expectTextInOrder(container: HTMLElement, values: readonly string[]) {
  const content = container.textContent ?? "";
  let cursor = -1;

  for (const value of values) {
    const next = content.indexOf(value, cursor + 1);
    expect(next, `${JSON.stringify(value)} should follow the previous copy`).toBeGreaterThan(
      cursor,
    );
    cursor = next;
  }
}

describe("HomePage", () => {
  it("preserves the approved belief-to-commitment journey and ordered copy", () => {
    renderHomepage();

    const hero = screen.getByTestId("home-hero");
    expect(
      within(hero).getByRole("heading", {
        level: 1,
        name: "The future needs creators.",
      }),
    ).toBeInTheDocument();
    expect(hero).toHaveTextContent(brand.motto);
    expect(hero).toHaveTextContent(
      "GT Nventionz awakens people to what is possible and helps them turn ambitious ideas into meaningful digital reality.",
    );

    const imaginationGap = screen.getByTestId("imagination-gap");
    expect(
      within(imaginationGap).getByRole("heading", {
        level: 2,
        name: "The Imagination Gap",
      }),
    ).toBeInTheDocument();
    expect(imaginationGap).toHaveTextContent(
      "Technological capability is advancing faster than many people’s awareness of what they can create.",
    );
    expect(imaginationGap).toHaveTextContent(brand.philosophy);

    const gateway = screen.getByTestId("audience-gateway-section");
    expect(
      within(gateway).getByRole("heading", {
        level: 2,
        name: "Choose Your Path",
      }),
    ).toBeInTheDocument();
    expect(
      within(gateway).getByRole("heading", {
        level: 3,
        name: audiences.founder.headline,
      }),
    ).toBeInTheDocument();
    expect(
      within(gateway).getByRole("heading", {
        level: 3,
        name: audiences.business.headline,
      }),
    ).toBeInTheDocument();

    const outcomeSystems = screen.getByTestId("outcome-systems");
    expect(
      within(outcomeSystems).getByRole("heading", {
        level: 2,
        name: "What We Help Create",
      }),
    ).toBeInTheDocument();
    expectTextInOrder(
      outcomeSystems,
      outcomes.flatMap((outcome) => [
        outcome.index,
        outcome.title,
        outcome.description,
      ]),
    );

    const process = screen.getByTestId("creation-process");
    expect(
      within(process).getByRole("heading", {
        level: 2,
        name: "The Creation Process",
      }),
    ).toBeInTheDocument();
    expectTextInOrder(
      process,
      creationProcess.flatMap((stage) => [
        stage.index,
        stage.title,
        stage.description,
      ]),
    );

    const accountability = screen.getByTestId("founder-accountability");
    expect(accountability).toHaveTextContent(founder.name);
    expect(accountability).toHaveTextContent(founder.role);
    expect(accountability).toHaveTextContent(founder.conviction);
    expect(accountability).toHaveTextContent(founder.directResponsibility);
    expect(accountability).toHaveTextContent(founder.projectSelectivity);
    expect(screen.getByTestId("founder-identity")).toHaveClass("min-w-0");
    expect(within(accountability).getByText(founder.name)).toHaveClass(
      "[overflow-wrap:anywhere]",
      "max-[359px]:text-2xl",
    );

    const finalInvitation = screen.getByTestId("final-application-cta");
    expect(finalInvitation).toHaveTextContent(
      "You do not need to know every technical answer. You need a meaningful opportunity and the willingness to build it properly.",
    );

    expect(document.body).not.toHaveTextContent(
      "Technology is expanding what people can create faster than most people can imagine their place within it.",
    );
    expect(document.body).not.toHaveTextContent(
      "The answer is not more spectacle.",
    );
    expect(document.body).not.toHaveTextContent(
      "Three outcomes. One creation partner.",
    );
    expect(document.body).not.toHaveTextContent(
      "From insight to an evolving reality.",
    );
  });

  it("integrates the complete seed-to-structure-to-two-directions field as decoration", () => {
    renderHomepage();

    const field = screen.getByTestId("possibility-field");
    expect(field.tagName).toBe("svg");
    expect(field).toHaveAttribute("data-motion", "static");
    expect(field).toHaveAttribute("data-phase", "directed");
    expect(field).toHaveAttribute("aria-hidden", "true");
    expect(field).toHaveAttribute("focusable", "false");
    expect(field).not.toHaveAttribute("tabindex");
    expect(field.querySelectorAll("[data-node]").length).toBeGreaterThan(0);
    expect(field.querySelectorAll("[data-edge]").length).toBeGreaterThan(0);
    expect(field.querySelectorAll("[data-direction]")).toHaveLength(2);
    expect(field.querySelector('[data-node-id="seed"]')).toBeInTheDocument();
    expect(field.querySelectorAll('[data-complete="true"]').length).toBe(
      field.querySelectorAll("[data-node], [data-edge]").length,
    );
    expect(field).toHaveClass("text-ion");
  });

  it("uses five native, keyboard-focusable links with exact destinations and practical targets", async () => {
    const user = userEvent.setup();
    renderHomepage();

    const founderHero = screen.getByTestId("hero-founder-path");
    const businessHero = screen.getByTestId("hero-business-path");
    const gateway = screen.getByTestId("audience-gateway");
    const founderGateway = within(gateway).getByRole("link", {
      name: /I have an idea/,
    });
    const businessGateway = within(gateway).getByRole("link", {
      name: /I have a business/,
    });
    const application = within(
      screen.getByTestId("final-application-cta"),
    ).getByRole("link", { name: "Apply to build with us" });

    expect(founderHero).toHaveAttribute("href", "/for-founders");
    expect(businessHero).toHaveAttribute("href", "/for-businesses");
    expect(founderGateway).toHaveAttribute("href", "/for-founders");
    expect(businessGateway).toHaveAttribute("href", "/for-businesses");
    expect(application).toHaveAttribute("href", "/apply");

    for (const link of [
      founderHero,
      businessHero,
      founderGateway,
      businessGateway,
      application,
    ]) {
      expect(link.tagName).toBe("A");
      expect(link).toHaveClass("focus-visible:ring-[3px]");
    }
    expect(founderHero).toHaveClass("min-h-12");
    expect(businessHero).toHaveClass("min-h-12");
    expect(founderGateway).toHaveClass("min-h-64");
    expect(businessGateway).toHaveClass("min-h-64");
    expect(application).toHaveClass("min-h-12");
    expect(application).toHaveClass(
      "bg-ion",
      "text-ion-foreground",
      "hover:bg-ion-hover",
      "h-auto!",
      "w-full",
      "min-w-0",
      "max-w-full",
      "whitespace-normal!",
      "sm:w-auto",
    );
    expect(application.className).not.toContain("text-[#");
    expect(application.className).not.toContain("hover:bg-[#");

    const preventNavigation = (event: MouseEvent) => event.preventDefault();
    window.addEventListener("click", preventNavigation);
    founderHero.focus();
    expect(founderHero).toHaveFocus();
    await user.keyboard("[Enter]");
    window.removeEventListener("click", preventNavigation);
    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("founder");
  });

  it("keeps launch-null process, collaborator, portrait, and proof fields absent", () => {
    renderHomepage();

    expect(screen.queryByText(/^Output:/)).not.toBeInTheDocument();
    expect(document.querySelector("[data-process-output]")).not.toBeInTheDocument();
    expect(document.querySelector("[data-founder-collaborator]")).not.toBeInTheDocument();
    expect(document.querySelector("[data-founder-portrait]")).not.toBeInTheDocument();
    expect(screen.queryByTestId("possibility-signal")).not.toBeInTheDocument();
    expect(screen.queryByText("Studio Concept")).not.toBeInTheDocument();
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/portfolio/i)).not.toBeInTheDocument();
  });

  it("omits empty and unverified Possibility Signal collections", () => {
    const { rerender } = renderHomepage([]);

    expect(screen.queryByTestId("possibility-signal")).not.toBeInTheDocument();

    rerender(
      <AudiencePreferenceProvider>
        <HomepageSections
          signals={[
            {
              ...verifiedConcept,
              verification: {
                ...verifiedConcept.verification,
                claimsVerified: false,
              },
            },
          ]}
        />
      </AudiencePreferenceProvider>,
    );

    expect(screen.queryByTestId("possibility-signal")).not.toBeInTheDocument();
    expect(screen.queryByText(verifiedConcept.title)).not.toBeInTheDocument();
  });

  it("shows one accurately labelled, verified Studio Concept when injected", () => {
    renderHomepage([
      verifiedConcept,
      {
        ...verifiedConcept,
        slug: "unverified",
        title: "Unverified possibility",
        approved: false,
      },
    ]);

    const signal = screen.getByTestId("possibility-signal");
    expect(signal).toHaveTextContent("Studio Concept");
    expect(signal).toHaveTextContent(verifiedConcept.title);
    expect(signal).toHaveTextContent(verifiedConcept.summary);
    expect(signal).toHaveTextContent(verifiedConcept.relationship);
    expect(signal).not.toHaveTextContent("Unverified possibility");
    expect(
      within(signal).getByText("Studio Concept"),
    ).toHaveClass("text-foreground");
    expect(within(signal).getByText("Studio Concept")).not.toHaveClass(
      "text-primary",
    );
  });

  it("has one H1, logical headings, no nested main, and one shell-owned main", () => {
    const { unmount } = renderHomepage();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelectorAll("main")).toHaveLength(0);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      "The Imagination Gap",
      "Choose Your Path",
      "What We Help Create",
      "The Creation Process",
      "Founder accountability",
      "You do not need to know every technical answer. You need a meaningful opportunity and the willingness to build it properly.",
    ]);

    unmount();

    render(
      <SiteShell initialTheme="light">
        <HomePage />
      </SiteShell>,
    );

    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId("site-main")).toContainElement(
      screen.getByTestId("home-hero"),
    );
  });

  it("locks the responsive and 200% zoom-safe hero contracts", () => {
    renderHomepage();

    const hero = screen.getByTestId("home-hero");
    const heading = within(hero).getByRole("heading", { level: 1 });
    const motto = within(hero).getByText("Invent. Innovate. Inspire.");
    const actions = screen.getByTestId("hero-actions");
    const founderAction = screen.getByTestId("hero-founder-path");
    const businessAction = screen.getByTestId("hero-business-path");

    expect(hero).toHaveClass(
      "grid-cols-1",
      "xl:grid-cols-[minmax(0,1.08fr)_minmax(24rem,.92fr)]",
      "px-3",
      "min-[360px]:px-5",
      "py-4",
      "min-[360px]:py-10",
      "md:py-12",
      "xl:py-16",
      "[@media(max-height:32rem)]:py-1!",
    );
    expect(hero).not.toHaveClass("py-20", "md:py-28");
    expect(heading).toHaveClass(
      "min-w-0",
      "max-w-[9ch]",
      "break-words",
      "text-[clamp(2rem,14vw,5.75rem)]",
      "[@media(max-height:32rem)]:mt-1!",
      "[@media(max-height:32rem)]:text-[clamp(2rem,8vw,3.25rem)]!",
      "[@media(max-height:32rem)]:leading-[0.88]!",
    );
    expect(heading.className).not.toContain("3.6rem");
    expect(motto).toHaveClass(
      "max-[359px]:whitespace-nowrap",
      "max-[359px]:text-[10px]",
      "max-[359px]:tracking-[0.08em]",
    );
    expect(actions).toHaveClass(
      "min-w-0",
      "max-w-full",
      "[@media(max-height:32rem)]:mt-2!",
    );
    for (const action of [founderAction, businessAction]) {
      expect(action).toHaveClass(
        "h-auto!",
        "w-full",
        "min-w-0",
        "max-w-full",
        "whitespace-normal!",
        "max-[359px]:gap-1",
        "max-[359px]:px-3",
        "sm:w-auto",
      );
    }
  });

  it("keeps the five-stage layout two-column at md and five-column at xl", () => {
    renderHomepage();

    const process = screen.getByTestId("creation-process");
    const beam = within(process).getByTestId("brand-process-beam");
    const list = within(process).getByRole("list");

    expect(beam).toHaveClass("mt-12", "md:mt-16");
    expect(list).toHaveClass("md:grid-cols-2", "xl:grid-cols-5");
    expect(list).not.toHaveClass("mt-12", "md:mt-16");
  });

  it("keeps the thesis stacked through tablet widths", () => {
    renderHomepage();

    const layout = screen.getByTestId("imagination-gap-layout");

    expect(layout).toHaveClass(
      "lg:grid-cols-[minmax(0,.6fr)_minmax(0,1.4fr)]",
      "lg:gap-12",
    );
    expect(layout).not.toHaveClass(
      "md:grid-cols-[minmax(0,.6fr)_minmax(0,1.4fr)]",
      "md:gap-12",
    );
  });

  it("lets the audience gateway reflow below 360 CSS pixels", () => {
    renderHomepage();

    const gateway = screen.getByTestId("audience-gateway");
    for (const link of within(gateway).getAllByRole("link")) {
      expect(link).toHaveClass(
        "min-w-0",
        "max-[359px]:p-4",
        "max-[359px]:[&_svg]:hidden",
      );
      expect(within(link).getByRole("heading", { level: 3 })).toHaveClass(
        "break-words",
        "max-[359px]:text-2xl",
      );
    }
  });

  it("allows long homepage headings to wrap at extreme zoom", () => {
    renderHomepage();

    expect(
      screen.getByRole("heading", { name: "The Imagination Gap" }),
    ).toHaveClass("[overflow-wrap:anywhere]");
    expect(
      screen.getByRole("heading", {
        name: /You do not need to know every technical answer/,
      }),
    ).toHaveClass("[overflow-wrap:anywhere]");
    for (const heading of within(
      screen.getByTestId("creation-process"),
    ).getAllByRole("heading", { level: 3 })) {
      expect(heading).toHaveClass("[overflow-wrap:anywhere]");
    }
  });
});
