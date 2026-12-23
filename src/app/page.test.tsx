import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { startStudio } from "@/components/home/creators/studio";
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
import {
  AudienceGatewaySection,
  CreationProcess,
  FinalApplicationCta,
  HomepageSections,
  OutcomeSystems,
  TrustAndPossibility,
} from "@/components/home/homepage-sections";
import { SiteShell } from "@/components/layout/site-shell";
import { audiences } from "@/content/audiences";
import { founder } from "@/content/founder";
import type { PossibilitySignal } from "@/content/possibilities";
import { creationProcess } from "@/content/process";
import { AUDIENCE_SESSION_KEY } from "@/lib/audience";
import HomePage from "./page";

// jsdom has no real 2D context. Control the first-paint signal independently
// of the network so the tests can also exercise the loading and timeout states.
vi.mock("@/components/home/creators/studio", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/components/home/creators/studio")>(),
  startStudio: vi.fn(() => ({ pause: vi.fn(), skip: vi.fn(), replay: vi.fn(), dispose: vi.fn() })),
}));

// The page reads the intro flag from the request's cookies.
const requestCookies = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => requestCookies.has(name) ? { name, value: requestCookies.get(name) } : undefined }),
}));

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

function renderHomepage() {
  return render(
    <AudiencePreferenceProvider>
      <HomepageSections />
    </AudiencePreferenceProvider>,
  );
}

// Sections parked off the homepage story until the owner decides where they
// go. Their copy stays in the code, so it stays under test.
function Parked({ signals = [] }: { signals?: readonly PossibilitySignal[] }) {
  return (
    <>
      <AudienceGatewaySection />
      <OutcomeSystems />
      <CreationProcess />
      <TrustAndPossibility signals={signals} />
      <FinalApplicationCta />
    </>
  );
}

function renderParked(signals: readonly PossibilitySignal[] = []) {
  return render(
    <AudiencePreferenceProvider>
      <Parked signals={signals} />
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
  it("tells the story in six beats, in the homepage's order and wording", () => {
    renderHomepage();

    const hero = screen.getByTestId("home-hero");
    expect(hero.querySelectorAll("[data-beat]")).toHaveLength(6);
    expectTextInOrder(hero, [
      "The future needs ambitious creators.",
      "to life?",
      "We’ll show you what your app or website could become, then build what people need first.",
      "You can build more than you think.",
      "Choose your path",
      "Where are you starting from?",
      audiences.founder.headline,
      audiences.founder.message,
      audiences.business.headline,
      audiences.business.message,
      "What’s the idea you keep coming back to?",
      "Apply to build with us",
    ]);
    expect(screen.queryByTestId("outcome-systems")).not.toBeInTheDocument();
    expect(screen.queryByTestId("creation-process")).not.toBeInTheDocument();
    for (const id of ["bring-to-life", "build-more", "choose-your-path", "your-path", "your-business", "apply-now"]) {
      expect(document.getElementById(id)).toBeInTheDocument();
    }
  });

  it("keeps the parked sections' approved copy intact", () => {
    renderParked();

    const imaginationGap = render(
      <AudiencePreferenceProvider><HomepageSections /></AudiencePreferenceProvider>,
    ).getByTestId("imagination-gap");
    expect(
      within(imaginationGap).getByRole("heading", {
        level: 2,
        name: "You can build more than you think.",
      }),
    ).toBeInTheDocument();
    expect(imaginationGap).toHaveTextContent(
      "If you can describe the problem, we can help you build the answer.",
    );
    expect(imaginationGap).toHaveTextContent("You don’t need to know how to code.");
    expect(imaginationGap).not.toHaveTextContent("Technological capability");

    const gateway = screen.getByTestId("audience-gateway-section");
    expect(
      within(gateway).getByRole("heading", {
        level: 2,
        name: "Where are you starting from?",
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
        name: "What could you build?",
      }),
    ).toBeInTheDocument();
    expectTextInOrder(outcomeSystems, [
      "Websites and shops",
      "Let customers check what’s in stock and reserve it for collection.",
      "Apps",
      "Help neighbours find a drill nearby and arrange to borrow it.",
      "AI tools",
      "Turn a voice note into a draft quote you can check and send.",
    ]);

    const process = screen.getByTestId("creation-process");
    expect(
      within(process).getByRole("heading", {
        level: 2,
        name: "How we work together",
      }),
    ).toBeInTheDocument();
    expectTextInOrder(
      process,
      creationProcess.flatMap((stage) => [stage.index, stage.title]),
    );
    expectTextInOrder(process, [
      "Who would you like to help?",
      "Together, we pick one problem to solve first.",
      "You try a clickable sketch before we start coding.",
      "We build and test the first version with you.",
      "We listen to the people using it and decide what to improve.",
    ]);

    const accountability = screen.getByTestId("founder-accountability");
    expect(accountability).toHaveTextContent(founder.name);
    expect(accountability).toHaveTextContent(founder.role);
    expect(accountability).toHaveTextContent(founder.conviction);
    expect(accountability).toHaveTextContent(founder.directResponsibility);
    expect(accountability).toHaveTextContent(founder.projectSelectivity);
    expect(screen.getByTestId("founder-identity")).toHaveClass("min-w-0");
    expect(within(accountability).getByText(founder.name)).toHaveClass(
      "[overflow-wrap:anywhere]",
    );

    const finalInvitation = screen.getByTestId("final-application-cta");
    expect(finalInvitation).toHaveTextContent(
      "What’s the idea you keep coming back to?",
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

  it("lets visitors bypass the intro and reach both paths while the artwork loads", async () => {
    const user = userEvent.setup();
    renderHomepage();

    const hero = screen.getByTestId("home-hero");
    const bulb = within(hero).getByRole("img", { name: /inside a glowing light bulb/i });
    expect(bulb.querySelector("svg clipPath")).toBeInTheDocument();
    expect(bulb.querySelector("canvas")).toBeInTheDocument();
    expect(hero).toHaveAttribute("data-creators-intro");
    await user.click(within(hero).getByRole("button", { name: "Skip intro" }));
    expect(hero).not.toHaveAttribute("data-creators-intro");
    expect(hero).not.toHaveAttribute("data-question");
    act(() => vi.mocked(startStudio).mock.calls.at(-1)![4]());
    expect(hero).not.toHaveAttribute("data-question");
    expect(within(hero.querySelector<HTMLElement>("[data-beat=\"0\"]")!).getAllByRole("link")).toHaveLength(2);
  });

  it("keeps the cast mounted and the question visible across repeated ten-second loops", () => {
    vi.useFakeTimers();
    try {
      renderHomepage();
      const hero = screen.getByTestId("home-hero");
      const canvas = hero.querySelector("canvas");
      const studio = vi.mocked(startStudio).mock;
      const onReady = studio.calls.at(-1)![2];
      const controller = studio.results.at(-1)!.value;
      act(() => onReady());
      expect(hero).toHaveAttribute("data-ready");
      expect(hero).toHaveAttribute("data-creators-intro");
      act(() => vi.advanceTimersByTime(3000));
      expect(hero).toHaveAttribute("data-creators-intro");
      act(() => studio.calls.at(-1)![4]());
      expect(hero).toHaveAttribute("data-question");
      expect(hero).not.toHaveAttribute("data-creators-intro");
      act(() => vi.advanceTimersByTime(30000));
      expect(hero).not.toHaveAttribute("data-creators-intro");
      expect(hero.querySelector("canvas")).toBe(canvas);
      expect(controller.dispose).not.toHaveBeenCalled();
      expect(controller.pause).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Pause animation" }));
      expect(controller.pause).toHaveBeenLastCalledWith(true);
      expect(hero).not.toHaveAttribute("data-question");
      fireEvent.click(screen.getByRole("button", { name: "Play animation" }));
      expect(controller.pause).toHaveBeenLastCalledWith(false);
      expect(hero).not.toHaveAttribute("data-question");
        const starts = studio.calls.length;
        const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
        try {
          fireEvent.click(screen.getByRole("button", { name: "Replay introduction" }));
          expect(controller.replay).toHaveBeenCalledOnce();
          expect(studio.calls).toHaveLength(starts);
          expect(hero.querySelector("canvas")).toBe(canvas);
          expect(hero).toHaveAttribute("data-creators-intro");
          expect(hero).not.toHaveAttribute("data-ready");
          act(() => onReady());
          act(() => studio.calls.at(-1)![4]());
          expect(hero).toHaveAttribute("data-question");
        } finally {
          scroll.mockRestore();
        }
    } finally {
      vi.useRealTimers();
    }
  });

  it("lets visitors finish the lettering with Escape without interrupting the cast", () => {
    renderHomepage();
    const hero = screen.getByTestId("home-hero");
    const studio = vi.mocked(startStudio).mock;
    const [, , ready, , slide] = studio.calls.at(-1)!;
    const player = studio.results.at(-1)!.value;
    act(() => { ready(); slide(); });
    expect(hero).toHaveAttribute("data-question");
    const heading = within(hero).getByRole("heading", { name: "What will you bring to life?" });
    const lines = heading.querySelectorAll("[data-ink-line]");
    expect(Array.from(lines, line => line.textContent)).toEqual(["What will", "you bring", "to life?"]);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(hero).not.toHaveAttribute("data-question");
    expect(player.pause).not.toHaveBeenCalled();
    expect(within(hero.querySelector<HTMLElement>("[data-beat=\"0\"]")!).getAllByRole("link")).toHaveLength(2);
  });

  it("reveals the actions on a slow connection and never replays over them", () => {
    vi.useFakeTimers();
    try {
      renderHomepage();
      const hero = screen.getByTestId("home-hero");
      act(() => vi.advanceTimersByTime(7000));
      expect(hero).not.toHaveAttribute("data-creators-intro");
      act(() => vi.mocked(startStudio).mock.calls.at(-1)![2]());
      expect(hero).toHaveAttribute("data-ready");
      expect(hero).not.toHaveAttribute("data-creators-intro");
    } finally {
      vi.useRealTimers();
    }
  });

  it("uses native, keyboard-focusable links with exact destinations and practical targets", async () => {
    const user = userEvent.setup();
    renderHomepage();

    const founderHero = screen.getByTestId("hero-founder-path");
    const businessHero = screen.getByTestId("hero-business-path");
    const founderGateway = screen.getByTestId("choice-founder-path");
    const businessGateway = screen.getByTestId("choice-business-path");
    const application = within(
      screen.getByTestId("final-invitation"),
    ).getByRole("link", { name: "Apply to build with us" });

    expect(founderHero).toHaveAttribute("href", "/for-founders");
    expect(businessHero).toHaveAttribute("href", "/for-businesses");
    expect(founderGateway).toHaveAttribute("href", "/for-founders");
    expect(businessGateway).toHaveAttribute("href", "/for-businesses");
    expect(application).toHaveAttribute("href", "/apply");
    // The plaza's two choices walk to a terrace; without script they still lead there.
    const choice = within(screen.getByTestId("choose-your-path"));
    expect(choice.getByRole("link", { name: "For founders" })).toHaveAttribute("href", "#your-path");
    expect(choice.getByRole("link", { name: "For businesses" })).toHaveAttribute("href", "#your-business");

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
    expect(founderHero).toHaveAttribute("href", "/for-founders");
    expect(businessHero).toHaveAttribute("href", "/for-businesses");
    expect(application).toHaveClass("h-auto!", "whitespace-normal!");

    const preventNavigation = (event: MouseEvent) => event.preventDefault();
    window.addEventListener("click", preventNavigation);
    act(() => founderHero.focus());
    expect(founderHero).toHaveFocus();
    await user.keyboard("[Enter]");
    window.removeEventListener("click", preventNavigation);
    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("founder");
  });

  it("keeps the parked gateway cards and invitation at practical targets", () => {
    renderParked();

    const gateway = screen.getByTestId("audience-gateway");
    for (const link of within(gateway).getAllByRole("link")) {
      expect(link).toHaveClass("min-h-64");
    }
    const application = within(
      screen.getByTestId("final-application-cta"),
    ).getByRole("link", { name: "Apply to build with us" });
    expect(application).toHaveClass(
      "min-h-12",
      "bg-[#0a0a0a]",
      "text-white",
      "h-auto!",
      "w-full",
      "min-w-0",
      "max-w-full",
      "whitespace-normal!",
      "sm:w-auto",
    );
  });

  it("keeps launch-null process, collaborator, portrait, and proof fields absent", () => {
    renderParked();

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
    const { rerender } = renderParked([]);

    expect(screen.queryByTestId("possibility-signal")).not.toBeInTheDocument();

    rerender(
      <AudiencePreferenceProvider>
        <Parked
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
    renderParked([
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
    expect(within(signal).getByText("Studio Concept")).not.toHaveClass(
      "text-primary",
    );
  });

  it("has one H1, logical headings, no nested main, and one shell-owned main", async () => {
    const { unmount } = renderHomepage();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelectorAll("main")).toHaveLength(0);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      "You can build more than you think.",
      "Where are you starting from?",
      audiences.founder.headline,
      audiences.business.headline,
      "What’s the idea you keep coming back to?",
    ]);

    unmount();

    render(
      <SiteShell initialTheme="light">
        {await HomePage()}
      </SiteShell>,
    );

    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId("site-main")).toContainElement(
      screen.getByTestId("home-hero"),
    );
  });

  it("keeps the approved hero introduction and both audience paths together", () => {
    renderHomepage();

    const hero = screen.getByTestId("home-hero");
    const heading = within(hero).getByRole("heading", { level: 1 });
    const service = within(hero).getByText(
      "We’ll show you what your app or website could become, then build what people need first.",
    );
    const actions = screen.getByTestId("hero-actions");
    const founderAction = screen.getByTestId("hero-founder-path");
    const businessAction = screen.getByTestId("hero-business-path");

    expect(hero).toContainElement(heading);
    expect(hero).toContainElement(service);
    expect(actions).toContainElement(founderAction);
    expect(actions).toContainElement(businessAction);
  });

  it("keeps the five-stage layout two-column at md and five-column at xl", () => {
    renderParked();

    const process = screen.getByTestId("creation-process");
    const list = within(process).getByRole("list");

    expect(list).toHaveClass("mt-10", "md:mt-12", "md:grid-cols-2", "xl:grid-cols-5");
  });

  it("puts each message in its own beat of the journey", () => {
    renderHomepage();

    const hero = screen.getByTestId("home-hero");
    const beatOf = (id: string) => screen.getByTestId(id).closest("[data-beat]");

    expect(beatOf("imagination-gap")).toHaveAttribute("data-beat", "1");
    expect(beatOf("choose-your-path")).toHaveAttribute("data-beat", "2");
    expect(beatOf("founder-path")).toHaveAttribute("data-beat", "3");
    expect(beatOf("business-path")).toHaveAttribute("data-beat", "4");
    expect(beatOf("business-path")).toHaveAttribute("data-side", "right");
    expect(beatOf("final-invitation")).toHaveAttribute("data-beat", "5");
    expect(within(hero).getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("lets the audience gateway reflow below 360 CSS pixels", () => {
    renderParked();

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
      screen.getByRole("heading", { name: /You can build more than you think/ }),
    ).toHaveClass("[overflow-wrap:anywhere]");
    expect(
      screen.getByRole("heading", {
        name: /What’s the idea you keep coming back to/,
      }),
    ).toHaveClass("[overflow-wrap:anywhere]");
    for (const path of ["founder-path", "business-path"]) {
      expect(within(screen.getByTestId(path)).getByRole("heading", { level: 2 })).toHaveClass("[overflow-wrap:anywhere]");
    }
    renderParked();
    for (const heading of within(
      screen.getByTestId("creation-process"),
    ).getAllByRole("heading", { level: 3 })) {
      expect(heading).toHaveClass("[overflow-wrap:anywhere]");
    }
  });

  it("plays the intro on a first visit and remembers that it has", async () => {
    requestCookies.clear();
    document.cookie = "gt-intro-seen=; Max-Age=0; Path=/";
    render(<AudiencePreferenceProvider>{await HomePage()}</AudiencePreferenceProvider>);

    const hero = screen.getByTestId("home-hero");
    expect(hero).toHaveAttribute("data-creators-intro");
    expect(document.cookie).not.toContain("gt-intro-seen=1");
    await userEvent.setup().click(within(hero).getByRole("button", { name: "Skip intro" }));
    expect(document.cookie).toContain("gt-intro-seen=1");
  });

  it("opens a returning visit on the finished page, and Replay still plays the intro", async () => {
    requestCookies.set("gt-intro-seen", "1");
    render(<AudiencePreferenceProvider>{await HomePage()}</AudiencePreferenceProvider>);

    const hero = screen.getByTestId("home-hero");
    expect(hero).not.toHaveAttribute("data-creators-intro");
    expect(hero).toHaveAttribute("data-returning");
    expect(within(hero).queryByRole("button", { name: "Skip intro" })).not.toBeInTheDocument();
    expect(vi.mocked(startStudio).mock.calls.at(-1)![5]).toBe(true);

    act(() => vi.mocked(startStudio).mock.calls.at(-1)![2]());
    await userEvent.setup().click(within(hero).getByRole("button", { name: "Replay introduction" }));
    expect(hero).toHaveAttribute("data-creators-intro");
    expect(hero).not.toHaveAttribute("data-returning");
    requestCookies.clear();
  });
});
