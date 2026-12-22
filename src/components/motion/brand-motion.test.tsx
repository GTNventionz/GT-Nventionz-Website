import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApplicationBoundary,
  BrandHeroHeading,
  BrandProcessBeam,
  BrandThesisReveal,
} from "./brand-motion";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const DESKTOP_FINE_QUERY =
  "(min-width: 48rem) and (hover:hover) and (pointer:fine)";
const XL_FINE_QUERY =
  "(min-width: 80rem) and (hover:hover) and (pointer:fine)";

type MediaListener = (event: MediaQueryListEvent) => void;

class ControllableMedia {
  private readonly queries = new Map<
    string,
    { matches: boolean; listeners: Set<MediaListener> }
  >();

  matchMedia = (query: string): MediaQueryList => {
    const state = this.state(query);
    return {
      get matches() {
        return state.matches;
      },
      media: query,
      onchange: null,
      addEventListener: (
        _type: string,
        listener: EventListenerOrEventListenerObject,
      ) => state.listeners.add(listener as MediaListener),
      removeEventListener: (
        _type: string,
        listener: EventListenerOrEventListenerObject,
      ) => state.listeners.delete(listener as MediaListener),
      addListener: (listener) => {
        if (listener) state.listeners.add(listener);
      },
      removeListener: (listener) => {
        if (listener) state.listeners.delete(listener);
      },
      dispatchEvent: () => false,
    };
  };

  set(query: string, matches: boolean) {
    const state = this.state(query);
    state.matches = matches;
    const event = { matches, media: query } as MediaQueryListEvent;
    for (const listener of state.listeners) listener(event);
  }

  listenerCount(query: string) {
    return this.state(query).listeners.size;
  }

  private state(query: string) {
    let state = this.queries.get(query);
    if (!state) {
      state = { matches: false, listeners: new Set() };
      this.queries.set(query, state);
    }
    return state;
  }
}

class ControllableIntersectionObserver implements IntersectionObserver {
  static instances: ControllableIntersectionObserver[] = [];
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0.2];
  readonly observed = new Set<Element>();
  disconnected = false;

  constructor(private readonly callback: IntersectionObserverCallback) {
    ControllableIntersectionObserver.instances.push(this);
  }

  observe = (target: Element) => this.observed.add(target);
  unobserve = (target: Element) => this.observed.delete(target);
  disconnect = () => {
    this.disconnected = true;
    this.observed.clear();
  };
  takeRecords = () => [];

  emit(target: Element, isIntersecting: boolean) {
    this.callback(
      [
        {
          target,
          isIntersecting,
          intersectionRatio: isIntersecting ? 1 : 0,
          boundingClientRect: target.getBoundingClientRect(),
          intersectionRect: target.getBoundingClientRect(),
          rootBounds: null,
          time: 0,
        } as IntersectionObserverEntry,
      ],
      this,
    );
  }
}

class TestResizeObserver implements ResizeObserver {
  static instances: TestResizeObserver[] = [];
  disconnected = false;
  constructor(private readonly callback: ResizeObserverCallback) {
    TestResizeObserver.instances.push(this);
  }
  observe = (target: Element) =>
    this.callback(
      [
        {
          target,
          contentRect: target.getBoundingClientRect(),
        } as ResizeObserverEntry,
      ],
      this,
    );
  unobserve = () => undefined;
  disconnect = () => {
    this.disconnected = true;
  };
}

let media: ControllableMedia;
let documentVisible = true;

function setVisible(visible: boolean) {
  documentVisible = visible;
  document.dispatchEvent(new Event("visibilitychange"));
}

async function activate(element: Element) {
  await act(async () => {
    media.set(REDUCED_QUERY, false);
    media.set(DESKTOP_FINE_QUERY, true);
    media.set(XL_FINE_QUERY, true);
    ControllableIntersectionObserver.instances.at(-1)?.emit(element, true);
    await Promise.all([
      import("@/components/magicui/animated-beam"),
      import("@/components/magicui/border-beam"),
      import("@/components/magicui/text-animate"),
      import("@/components/magicui/text-reveal"),
    ]);
    await Promise.resolve();
  });
}

beforeEach(() => {
  media = new ControllableMedia();
  documentVisible = true;
  ControllableIntersectionObserver.instances = [];
  TestResizeObserver.instances = [];
  vi.useFakeTimers();

  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (documentVisible ? "visible" : "hidden"),
  });
  window.matchMedia = media.matchMedia;
  window.IntersectionObserver = ControllableIntersectionObserver;
  window.ResizeObserver = TestResizeObserver;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("BrandHeroHeading", () => {
  it("renders one complete, named H1 before capability resolution", () => {
    render(<BrandHeroHeading />);
    const heading = screen.getByRole("heading", {
      level: 1,
      name: "The future needs ambitious creators.",
    });

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(heading).toHaveAttribute("data-motion", "static");
    expect(heading).toHaveClass(
      "max-w-[9ch]",
      "text-[clamp(2rem,14vw,5.75rem)]",
      "[@media(max-height:32rem)]:text-[clamp(2rem,8vw,3.25rem)]!",
    );
    expect(screen.queryByTestId("text-animate-visual")).not.toBeInTheDocument();
  });

  it("uses one aria-hidden visual layer once, then returns to static", async () => {
    render(<BrandHeroHeading />);
    const heading = screen.getByRole("heading", { level: 1 });
    const stableWrapper = heading.parentElement;
    const observer = ControllableIntersectionObserver.instances.at(-1);
    expect(stableWrapper).not.toBeNull();
    expect(observer?.observed.has(stableWrapper as Element)).toBe(true);
    await activate(stableWrapper as Element);

    const activeHeading = screen.getByRole("heading", { level: 1 });
    expect(activeHeading).toBe(heading);
    expect(activeHeading).toHaveAttribute("data-motion", "active");
    const base = activeHeading.querySelector("[data-hero-heading-base]");
    expect(base).toHaveTextContent("The future needs ambitious creators.");
    expect(base).not.toHaveAttribute("aria-hidden");
    expect(base).not.toHaveStyle({ opacity: "0" });
    expect(base).not.toHaveStyle({ visibility: "hidden" });
    expect(screen.getByTestId("text-animate-visual")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getByTestId("text-animate-visual")).toHaveClass(
      "brand-native-text-animate",
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    await act(async () => observer?.emit(stableWrapper as Element, false));
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "data-motion",
      "static",
    );
    expect(screen.queryByTestId("text-animate-visual")).not.toBeInTheDocument();

    await act(async () => observer?.emit(stableWrapper as Element, true));
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "data-motion",
      "static",
    );

    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "data-motion",
      "static",
    );
    expect(screen.queryByTestId("text-animate-visual")).not.toBeInTheDocument();

    act(() => {
      observer?.emit(stableWrapper as Element, false);
      observer?.emit(stableWrapper as Element, true);
    });
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "data-motion",
      "static",
    );
  });
});

describe("BrandThesisReveal", () => {
  it("preserves the exact thesis H2 and static body geometry", () => {
    render(<BrandThesisReveal />);
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "The Imagination Gap",
    });

    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(heading).toHaveAttribute("data-motion", "static");
    expect(heading).toHaveClass("[overflow-wrap:anywhere]", "text-4xl", "sm:text-6xl");
    expect(screen.queryByTestId("text-reveal")).not.toBeInTheDocument();
  });

  it("uses a bounded aria-hidden visual reveal only while active and in view", async () => {
    render(<BrandThesisReveal />);
    const wrapper = screen.getByTestId("brand-thesis-reveal");
    const stableHeading = screen.getByRole("heading", { level: 2 });
    await activate(wrapper);

    expect(wrapper).toHaveAttribute("data-motion", "active");
    expect(screen.getByRole("heading", { level: 2 })).toBe(stableHeading);
    const base = stableHeading.querySelector("[data-thesis-heading-base]");
    expect(base).toHaveTextContent("The Imagination Gap");
    expect(base).not.toHaveStyle({ opacity: "0" });
    expect(base).not.toHaveStyle({ visibility: "hidden" });
    const visual = screen.getByTestId("text-reveal");
    expect(visual).toHaveAttribute("aria-hidden", "true");
    expect(visual.className).not.toContain("max-h-[125vh]");
    expect(visual.className).not.toContain("overflow-clip");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAccessibleName(
      "The Imagination Gap",
    );

    act(() =>
      ControllableIntersectionObserver.instances.at(-1)?.emit(wrapper, false),
    );
    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.queryByTestId("text-reveal")).not.toBeInTheDocument();
  });
});

describe("BrandProcessBeam", () => {
  it("always renders the static five-stage connector", () => {
    render(
      <BrandProcessBeam>
        <ol aria-label="Process"><li>Discover</li></ol>
      </BrandProcessBeam>,
    );
    const wrapper = screen.getByTestId("brand-process-beam");

    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.getByTestId("process-static-connector")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.queryByTestId("animated-beam")).not.toBeInTheDocument();
    expect(within(wrapper).getByRole("list", { name: "Process" })).toBeInTheDocument();
  });

  it("runs one finite beam, unmounts it, and never replays", async () => {
    render(
      <BrandProcessBeam>
        <ol><li>Discover</li></ol>
      </BrandProcessBeam>,
    );
    const wrapper = screen.getByTestId("brand-process-beam");
    await activate(wrapper);

    expect(wrapper).toHaveAttribute("data-motion", "active");
    const beam = screen.getByTestId("animated-beam");
    expect(beam).toHaveAttribute("aria-hidden", "true");
    expect(beam).toHaveAttribute("data-repeat", "0");
    expect(beam.outerHTML).not.toContain("Infinity");
    expect(beam.querySelector("[data-native-beam-path]")).toHaveClass(
      "brand-native-beam-path",
    );

    act(() => vi.advanceTimersByTime(2_200));
    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.queryByTestId("animated-beam")).not.toBeInTheDocument();
    expect(TestResizeObserver.instances.at(-1)?.disconnected).toBe(true);

    act(() => {
      ControllableIntersectionObserver.instances.at(-1)?.emit(wrapper, false);
      ControllableIntersectionObserver.instances.at(-1)?.emit(wrapper, true);
    });
    expect(screen.queryByTestId("animated-beam")).not.toBeInTheDocument();
  });

  it("does not report active at the two-column desktop breakpoint", async () => {
    render(
      <BrandProcessBeam>
        <ol><li>Discover</li></ol>
      </BrandProcessBeam>,
    );
    const wrapper = screen.getByTestId("brand-process-beam");

    await act(async () => {
      media.set(REDUCED_QUERY, false);
      media.set(DESKTOP_FINE_QUERY, true);
      media.set(XL_FINE_QUERY, false);
      ControllableIntersectionObserver.instances.at(-1)?.emit(wrapper, true);
    });

    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.queryByTestId("animated-beam")).not.toBeInTheDocument();
  });

  it("removes the beam and timer when reduced, hidden, coarse, or offscreen", async () => {
    render(
      <BrandProcessBeam>
        <ol><li>Discover</li></ol>
      </BrandProcessBeam>,
    );
    const wrapper = screen.getByTestId("brand-process-beam");
    await activate(wrapper);
    expect(wrapper).toHaveAttribute("data-motion", "active");

    await act(async () => setVisible(false));
    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.queryByTestId("animated-beam")).not.toBeInTheDocument();

    act(() => {
      setVisible(true);
      media.set(REDUCED_QUERY, true);
    });
    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.queryByTestId("animated-beam")).not.toBeInTheDocument();

    act(() => {
      media.set(REDUCED_QUERY, false);
      media.set(XL_FINE_QUERY, false);
    });
    expect(wrapper).toHaveAttribute("data-motion", "static");
  });
});

describe("ApplicationBoundary", () => {
  it("preserves static content without changing parent geometry", () => {
    render(
      <ApplicationBoundary>
        <a href="/apply">Apply to build with us</a>
      </ApplicationBoundary>,
    );
    const wrapper = screen.getByTestId("application-boundary");

    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(wrapper).toHaveClass("relative");
    expect(wrapper).not.toHaveClass("bg-surface", "p-8", "rounded-[2.5rem]");
    expect(screen.getByRole("link", { name: "Apply to build with us" })).toHaveAttribute(
      "href",
      "/apply",
    );
    expect(screen.queryByTestId("border-beam")).not.toBeInTheDocument();
  });

  it("runs a token-coloured border pass once behind a z-10 content layer", async () => {
    render(
      <ApplicationBoundary>
        <a href="/apply">Apply to build with us</a>
      </ApplicationBoundary>,
    );
    const wrapper = screen.getByTestId("application-boundary");
    await activate(wrapper);

    expect(wrapper).toHaveAttribute("data-motion", "active");
    const beam = screen.getByTestId("border-beam");
    expect(beam).toHaveAttribute("aria-hidden", "true");
    expect(beam).toHaveAttribute("data-repeat", "0");
    expect(beam).toHaveStyle({
      "--color-from": "var(--primary)",
      "--color-to": "var(--ion)",
    });
    expect(
      beam.querySelector("[data-native-border-beam-track]"),
    ).toHaveClass("brand-native-border-beam-track");
    expect(screen.getByTestId("application-boundary-content")).toHaveClass(
      "relative",
      "z-10",
    );

    act(() => vi.advanceTimersByTime(1_900));
    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.queryByTestId("border-beam")).not.toBeInTheDocument();
  });

  it("removes an active border pass on a live reduced-motion change", async () => {
    render(
      <ApplicationBoundary>
        <a href="/apply">Apply to build with us</a>
      </ApplicationBoundary>,
    );
    const wrapper = screen.getByTestId("application-boundary");
    await activate(wrapper);
    expect(wrapper).toHaveAttribute("data-motion", "active");

    await act(async () => media.set(REDUCED_QUERY, true));
    expect(wrapper).toHaveAttribute("data-motion", "static");
    expect(screen.queryByTestId("border-beam")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Apply to build with us" })).toBeVisible();
  });
});

describe("Task 9 source boundary", () => {
  it("owns exactly the five approved Magic UI production sources", () => {
    const directory = resolve(process.cwd(), "src/components/magicui");
    expect(readdirSync(directory).sort()).toEqual([
      "animated-beam.tsx",
      "border-beam.tsx",
      "interactive-grid-pattern.tsx",
      "text-animate.tsx",
      "text-reveal.tsx",
    ]);
  });

  it("keeps route and structural composition server-rendered", () => {
    for (const file of [
      "src/components/home/homepage-sections.tsx",
      "src/components/layout/site-shell.tsx",
      "src/app/page.tsx",
      "src/app/layout.tsx",
    ]) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source).not.toMatch(/^["']use client["'];?/m);
    }
  });

  it("records pinned upstream provenance and the retained MIT notice", () => {
    const provenance = readFileSync(
      resolve(process.cwd(), "docs/licenses/magic-ui.md"),
      "utf8",
    );
    expect(provenance).toContain(
      "8e5e9eb7c2a7e7ac1440f413b847d7ddb9c67e0a",
    );
    for (const component of [
      "animated-beam",
      "border-beam",
      "interactive-grid-pattern",
      "text-animate",
      "text-reveal",
    ]) {
      expect(provenance).toContain(
        `https://magicui.design/r/${component}.json`,
      );
    }
    expect(provenance).toContain("MIT License");
    expect(provenance).toContain("Copyright (c) Magic UI");
  });

  it("uses local Magic UI imports and no hard-coded beam colours", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/components/motion/brand-motion.tsx"),
      "utf8",
    );
    expect(source).toContain("@/components/magicui/animated-beam");
    expect(source).toContain("@/components/magicui/border-beam");
    expect(source).toContain("@/components/magicui/text-animate");
    expect(source).toContain("@/components/magicui/text-reveal");
    expect(source).not.toMatch(/#[\da-f]{3,8}/i);
    expect(source).not.toContain('repeat: Infinity');
  });

  it("keeps the Task 9 client surface free of the Motion runtime", () => {
    for (const file of [
      "src/components/motion/ambient-grid.tsx",
      "src/components/motion/brand-motion.tsx",
      "src/components/magicui/animated-beam.tsx",
      "src/components/magicui/border-beam.tsx",
      "src/components/magicui/interactive-grid-pattern.tsx",
      "src/components/magicui/text-animate.tsx",
      "src/components/magicui/text-reveal.tsx",
    ]) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source).not.toMatch(
        /(?:from\s+["']motion(?:\/react)?["']|import\(["']motion(?:\/react)?["']\))/,
      );
    }
  });

  it("cleans media listeners and observers on unmount", () => {
    const { unmount } = render(<BrandHeroHeading />);
    const observer = ControllableIntersectionObserver.instances.at(-1);
    unmount();

    expect(media.listenerCount(REDUCED_QUERY)).toBe(0);
    expect(media.listenerCount(DESKTOP_FINE_QUERY)).toBe(0);
    expect(observer?.disconnected).toBe(true);
  });
});
