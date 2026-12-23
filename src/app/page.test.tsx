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
import { whatWeDo } from "@/content/site";
import { AUDIENCE_SESSION_KEY } from "@/lib/audience";
import HomePage from "./page";

// jsdom has no real 2D context. Control the first-paint signal independently
// of the network so the tests can also exercise the loading and timeout states.
vi.mock("@/components/home/creators/studio", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/components/home/creators/studio")>(),
  startStudio: vi.fn(() => ({ pause: vi.fn(), skip: vi.fn(), replay: vi.fn(), dispose: vi.fn() })),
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
      "Website and app studio",
      "to life?",
      whatWeDo,
      "What we build",
      "A booking page. A\u00a0shop. An\u00a0app.",
      "Where are you starting from?",
      audiences.founder.headline,
      audiences.founder.message,
      audiences.business.headline,
      audiences.business.message,
      "So, what will you bring to life?",
      "Start a project",
    ]);
    expect(screen.queryByTestId("outcome-systems")).not.toBeInTheDocument();
    expect(screen.queryByTestId("creation-process")).not.toBeInTheDocument();
    for (const id of ["bring-to-life", "build-more", "choose-your-path", "your-path", "your-business", "apply-now"]) {
      expect(document.getElementById(id)).toBeInTheDocument();
    }
  });

  it("keeps the parked sections' approved copy intact", () => {
    renderParked();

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
      "We ask who you’d like to help",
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

  it("lets visitors bypass the intro and step inside while the artwork loads", async () => {
    const user = userEvent.setup();
    renderHomepage();

    const hero = screen.getByTestId("home-hero");
    expect(within(hero).getByRole("img", { name: /inside a glowing light bulb/i })).toBeInTheDocument();
    const bulb = hero.querySelector("[data-glass]")!;
    expect(bulb.querySelector("svg clipPath")).toBeInTheDocument();
    expect(bulb.querySelector("canvas")).toBeInTheDocument();
    expect(hero).toHaveAttribute("data-creators-intro");
    await user.click(within(hero).getByRole("button", { name: "Skip intro" }));
    expect(hero).not.toHaveAttribute("data-creators-intro");
    expect(hero).not.toHaveAttribute("data-question");
    act(() => vi.mocked(startStudio).mock.calls.at(-1)![4]());
    expect(hero).not.toHaveAttribute("data-question");
    expect(within(hero.querySelector<HTMLElement>("[data-beat=\"0\"]")!).getAllByRole("link")).toHaveLength(1);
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
    expect(within(hero.querySelector<HTMLElement>("[data-beat=\"0\"]")!).getAllByRole("link")).toHaveLength(1);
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

    const beat = (id: string) => within(screen.getByTestId(id));
    const application = beat("final-invitation").getByRole("link", { name: "Start a project" });
    expect(application).toHaveAttribute("href", "/apply");
    const opens = [application];

    // Until the scenes made for them, every button stays in the journey: it
    // glides to the next scene, and without script the address still leads there.
    for (const [id, name, to] of [
      ["hero-actions", "See what we build", "build-more"],
      ["what-we-build", "Choose your starting point", "choose-your-path"],
      ["choose-your-path", audiences.founder.glide, "your-path"],
      ["choose-your-path", audiences.business.glide, "your-business"],
    ]) {
      const link = beat(id).getByRole("link", { name });
      expect(link).toHaveAttribute("href", `#${to}`);
      expect(link).toHaveAttribute("data-go", to);
      expect(document.getElementById(to)).toBeInTheDocument();
      opens.push(link);
    }
    for (const path of ["founder", "business"] as const) {
      const apply = beat(`${path}-path`).getByRole("link", { name: audiences[path].apply });
      expect(apply).toHaveAttribute("href", `/apply?audience=${path}`);
      const more = beat(`${path}-path`).getByRole("link", { name: audiences[path].more });
      expect(more).toHaveAttribute("href", audiences[path].href);
      opens.push(apply, more);
    }
    for (const link of opens) {
      expect(link.tagName).toBe("A");
      expect(link).toHaveClass("focus-visible:ring-[3px]");
    }
    expect(application).toHaveClass("h-auto!", "whitespace-normal!");

    const more = screen.getByTestId("choice-founder-path");
    const preventNavigation = (event: MouseEvent) => event.preventDefault();
    window.addEventListener("click", preventNavigation);
    act(() => more.focus());
    expect(more).toHaveFocus();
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
    ).getByRole("link", { name: "Start a project" });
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
      "A booking page. A\u00a0shop. An\u00a0app.",
      "Where are you starting from?",
      audiences.founder.headline,
      audiences.business.headline,
      "So, what will you bring to life?",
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

  it("says what the studio does on the first screen, beside one button", () => {
    renderHomepage();

    const first = within(screen.getByTestId("home-hero").querySelector<HTMLElement>('[data-beat="0"]')!);
    expect(first.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(first.getByText(whatWeDo)).toBeInTheDocument();
    expect(first.getAllByRole("link").map((link) => link.textContent)).toEqual(["See what we build"]);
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

    expect(beatOf("what-we-build")).toHaveAttribute("data-beat", "1");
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
      screen.getByRole("heading", { name: /A booking page/ }),
    ).toHaveClass("[overflow-wrap:anywhere]");
    expect(
      screen.getByRole("heading", {
        name: /So, what will you bring to life/,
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

  it("returns to the scene you left with Back, and starts a new visit at the top", () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    try {
      window.history.pushState(null, "");
      const { unmount } = renderHomepage();
      expect(scroll).not.toHaveBeenCalled();
      vi.stubGlobal("scrollY", 5022);
      unmount();
      const first = window.history.state;
      vi.stubGlobal("scrollY", 0);
      window.history.pushState(null, "");
      renderHomepage().unmount();
      expect(scroll).not.toHaveBeenCalled();
      window.history.replaceState(first, "");
      renderHomepage();
      expect(scroll).toHaveBeenCalledWith({ top: 5022, behavior: "instant" });
    } finally {
      vi.unstubAllGlobals();
      scroll.mockRestore();
      window.history.replaceState(null, "");
    }
  });

  it("takes you there even when a button is pressed before the world is drawn", () => {
    renderHomepage();
    const place = document.getElementById("build-more")!, entries = window.history.length;
    place.scrollIntoView = vi.fn();
    const link = within(screen.getByTestId("hero-actions")).getByRole("link", { name: "See what we build" });
    expect(fireEvent.click(link)).toBe(false); // no #address, which Back could not return from
    expect(place.scrollIntoView).toHaveBeenCalledWith({ behavior: "instant" });
    expect(screen.getByRole("heading", { name: /A booking page/ })).toHaveFocus();
    expect(window.history.length).toBe(entries);
  });

  it("plays the opening on every load, however often it has been seen", async () => {
    for (let visit = 0; visit < 2; visit++) {
      const { unmount } = renderHomepage();
      const hero = screen.getByTestId("home-hero");
      expect(hero).toHaveAttribute("data-creators-intro");
      await userEvent.setup().click(within(hero).getByRole("button", { name: "Skip intro" }));
      expect(hero).not.toHaveAttribute("data-creators-intro");
      unmount();
    }
    expect(document.cookie).not.toContain("intro");
  });

  it("goes straight to its place when the page opens part-way down", () => {
    vi.stubGlobal("scrollY", 900);
    renderHomepage();
    expect(screen.getByTestId("home-hero")).not.toHaveAttribute("data-creators-intro");
    vi.unstubAllGlobals();
  });

  it("plays the opening again from Replay", async () => {
    renderHomepage();
    const hero = screen.getByTestId("home-hero");
    act(() => vi.mocked(startStudio).mock.calls.at(-1)![2]());
    const user = userEvent.setup();
    await user.click(within(hero).getByRole("button", { name: "Skip intro" }));
    await user.click(within(hero).getByRole("button", { name: "Replay introduction" }));
    expect(hero).toHaveAttribute("data-creators-intro");
  });
});
