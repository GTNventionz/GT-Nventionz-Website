import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  calculateNodeOffset,
  clientPointToSvg,
  PossibilityField,
} from "./possibility-field";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const FINE_POINTER_QUERY = "(hover:hover) and (pointer:fine)";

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
      ) => {
        state.listeners.add(listener as MediaListener);
      },
      removeEventListener: (
        _type: string,
        listener: EventListenerOrEventListenerObject,
      ) => {
        state.listeners.delete(listener as MediaListener);
      },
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

type IntersectionCallback = IntersectionObserverCallback;

class ControllableIntersectionObserver implements IntersectionObserver {
  static instances: ControllableIntersectionObserver[] = [];
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0.2];
  readonly observed = new Set<Element>();
  disconnected = false;

  constructor(private readonly callback: IntersectionCallback) {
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

class ControllableResizeObserver implements ResizeObserver {
  static instances: ControllableResizeObserver[] = [];
  readonly observed = new Set<Element>();
  disconnected = false;

  constructor(private readonly callback: ResizeObserverCallback) {
    ControllableResizeObserver.instances.push(this);
  }

  observe = (target: Element) => this.observed.add(target);
  unobserve = (target: Element) => this.observed.delete(target);
  disconnect = () => {
    this.disconnected = true;
    this.observed.clear();
  };

  emit(target: Element) {
    this.callback(
      [
        {
          target,
          contentRect: target.getBoundingClientRect(),
          borderBoxSize: [],
          contentBoxSize: [],
          devicePixelContentBoxSize: [],
        } as unknown as ResizeObserverEntry,
      ],
      this,
    );
  }
}

class ControllableAnimationFrames {
  private nextId = 1;
  readonly callbacks = new Map<number, FrameRequestCallback>();
  readonly cancelled: number[] = [];

  request = (callback: FrameRequestCallback) => {
    const id = this.nextId++;
    this.callbacks.set(id, callback);
    return id;
  };

  cancel = (id: number) => {
    this.cancelled.push(id);
    this.callbacks.delete(id);
  };

  flush() {
    const queued = [...this.callbacks.entries()];
    this.callbacks.clear();
    for (const [, callback] of queued) callback(16);
  }
}

let media: ControllableMedia;
let frames: ControllableAnimationFrames;
let documentVisible = true;

function field() {
  return screen.getByTestId("possibility-field");
}

function setDocumentVisible(visible: boolean) {
  documentVisible = visible;
  document.dispatchEvent(new Event("visibilitychange"));
}

function setSvgGeometry(
  svg: SVGSVGElement,
  {
    width = 680,
    height = 500,
    inverse = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
  }: {
    width?: number;
    height?: number;
    inverse?: Pick<DOMMatrix, "a" | "b" | "c" | "d" | "e" | "f">;
  } = {},
) {
  vi.spyOn(svg, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  });
  Object.defineProperty(svg, "createSVGPoint", {
    configurable: true,
    value: () => ({
      x: 0,
      y: 0,
      matrixTransform(matrix: Pick<DOMMatrix, "a" | "b" | "c" | "d" | "e" | "f">) {
        return {
          x: this.x * matrix.a + this.y * matrix.c + matrix.e,
          y: this.x * matrix.b + this.y * matrix.d + matrix.f,
        };
      },
    }),
  });
  Object.defineProperty(svg, "getScreenCTM", {
    configurable: true,
    value: () => ({
      inverse: () => inverse,
    }),
  });
}

function makeActive(svg = field() as unknown as SVGSVGElement) {
  window.requestAnimationFrame = frames.request;
  window.cancelAnimationFrame = frames.cancel;
  setSvgGeometry(svg);
  act(() => {
    media.set(REDUCED_QUERY, false);
    media.set(FINE_POINTER_QUERY, true);
    ControllableIntersectionObserver.instances.at(-1)?.emit(svg, true);
  });
}

beforeEach(() => {
  media = new ControllableMedia();
  frames = new ControllableAnimationFrames();
  documentVisible = true;
  ControllableIntersectionObserver.instances = [];
  ControllableResizeObserver.instances = [];

  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (documentVisible ? "visible" : "hidden"),
  });
  window.matchMedia = media.matchMedia;
  window.IntersectionObserver = ControllableIntersectionObserver;
  window.ResizeObserver = ControllableResizeObserver;
  Object.defineProperty(window, "requestAnimationFrame", {
    configurable: true,
    writable: true,
    value: frames.request,
  });
  Object.defineProperty(window, "cancelAnimationFrame", {
    configurable: true,
    writable: true,
    value: frames.cancel,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PossibilityField", () => {
  it("server-renders a complete directed composition before JavaScript or capability resolution", () => {
    const markup = renderToString(<PossibilityField />);
    const container = document.createElement("div");
    container.innerHTML = markup;
    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("data-motion", "static");
    expect(svg).toHaveAttribute("data-phase", "directed");
    expect(svg?.querySelectorAll("[data-node]").length).toBeGreaterThan(0);
    expect(svg?.querySelectorAll("[data-edge]").length).toBeGreaterThan(0);
    expect(svg?.querySelectorAll("[data-direction]")).toHaveLength(2);
    expect(svg?.querySelectorAll('[data-complete="true"]').length).toBe(
      svg?.querySelectorAll("[data-node], [data-edge]").length,
    );
  });

  it("hydrates from the complete directed server frame without replacing it with latent content", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<PossibilityField />);
    document.body.append(container);
    const beforeHydration = container.querySelector("svg");
    let root: Root | undefined;

    expect(beforeHydration).toHaveAttribute("data-motion", "static");
    expect(beforeHydration).toHaveAttribute("data-phase", "directed");

    await act(async () => {
      root = hydrateRoot(container, <PossibilityField />);
    });

    const afterHydration = container.querySelector("svg");
    expect(afterHydration).toBe(beforeHydration);
    expect(afterHydration).toHaveAttribute("data-motion", "static");
    expect(afterHydration).toHaveAttribute("data-phase", "directed");
    expect(afterHydration?.querySelectorAll('[data-complete="true"]').length).toBe(
      afterHydration?.querySelectorAll("[data-node], [data-edge]").length,
    );

    act(() => root?.unmount());
    container.remove();
  });

  it("keeps the complete base visually stable while finite emphasis starts latent", () => {
    vi.useFakeTimers();
    render(<PossibilityField />);
    const svg = field() as unknown as SVGSVGElement;
    const baseEdge = svg.querySelector(
      '[data-layer="base"] [data-edge]',
    );
    const emphasis = svg.querySelector('[data-layer="emphasis"]');
    const basePresentation = {
      opacity: baseEdge?.getAttribute("opacity"),
      stroke: baseEdge?.getAttribute("stroke"),
      strokeWidth: baseEdge?.getAttribute("stroke-width"),
    };

    expect(emphasis).toHaveAttribute("data-emphasis-phase", "none");
    expect(
      svg.querySelectorAll('[data-emphasis-node][opacity="0"]'),
    ).toHaveLength(svg.querySelectorAll("[data-emphasis-node]").length);
    expect(
      svg.querySelectorAll('[data-emphasis-edge][opacity="0"]'),
    ).toHaveLength(svg.querySelectorAll("[data-emphasis-edge]").length);

    makeActive(svg);

    expect(svg).toHaveAttribute("data-phase", "latent");
    expect(emphasis).toHaveAttribute("data-emphasis-phase", "latent");
    expect({
      opacity: baseEdge?.getAttribute("opacity"),
      stroke: baseEdge?.getAttribute("stroke"),
      strokeWidth: baseEdge?.getAttribute("stroke-width"),
    }).toEqual(basePresentation);
    expect(
      svg.querySelectorAll('[data-emphasis-node]:not([opacity="0"])'),
    ).toHaveLength(1);
    expect(
      svg.querySelectorAll('[data-emphasis-edge]:not([opacity="0"])'),
    ).toHaveLength(0);
    expect(
      svg
        .querySelector<SVGCircleElement>('[data-emphasis-node="seed"]')
        ?.style.transition,
    ).toContain("r 360ms");
  });

  it("paints both glow layers behind contrast-safe base and emphasis graph strokes", () => {
    render(<PossibilityField />);
    const svg = field();
    const energy = svg.querySelector("[data-emphasis-energy]");
    const base = svg.querySelector('[data-layer="base"]');
    const baseEdge = base?.querySelector(
      "[data-edge]:not([data-direction])",
    );
    const emphasisEdge = svg.querySelector(
      "[data-emphasis-edge]:not([data-emphasis-direction])",
    );

    expect(
      energy?.compareDocumentPosition(base as Node) ??
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(baseEdge).toHaveAttribute("stroke", "var(--muted)");
    expect(baseEdge).toHaveAttribute("opacity", "0.8");
    expect(emphasisEdge).toHaveAttribute("stroke", "var(--primary)");
    expect(emphasisEdge).toHaveAttribute("opacity", "0");
  });

  it("keeps unresolved, reduced, and coarse capability states complete and static", () => {
    render(<PossibilityField />);
    const svg = field();

    expect(svg).toHaveAttribute("data-motion", "static");
    expect(svg).toHaveAttribute("data-phase", "directed");
    expect(svg.querySelectorAll('[data-complete="true"]').length).toBe(
      svg.querySelectorAll("[data-node], [data-edge]").length,
    );

    act(() => {
      media.set(REDUCED_QUERY, true);
      media.set(FINE_POINTER_QUERY, true);
      ControllableIntersectionObserver.instances.at(-1)?.emit(svg, true);
    });
    expect(svg).toHaveAttribute("data-motion", "static");
    expect(frames.callbacks.size).toBe(0);

    act(() => {
      media.set(REDUCED_QUERY, false);
      media.set(FINE_POINTER_QUERY, false);
    });
    expect(svg).toHaveAttribute("data-motion", "static");
    expect(frames.callbacks.size).toBe(0);
  });

  it("responds safely to live reduced-motion and fine/coarse capability changes", () => {
    vi.useFakeTimers();
    render(<PossibilityField />);
    const svg = field();
    makeActive(svg as unknown as SVGSVGElement);

    expect(svg).toHaveAttribute("data-motion", "active");
    expect(svg).toHaveAttribute("data-phase", "latent");

    act(() => media.set(REDUCED_QUERY, true));
    expect(svg).toHaveAttribute("data-motion", "static");

    act(() => media.set(REDUCED_QUERY, false));
    expect(svg).toHaveAttribute("data-motion", "active");

    act(() => media.set(FINE_POINTER_QUERY, false));
    expect(svg).toHaveAttribute("data-motion", "static");

    act(() => media.set(FINE_POINTER_QUERY, true));
    expect(svg).toHaveAttribute("data-motion", "active");
  });

  it("runs the four conceptual phases once and then rests in directed", () => {
    vi.useFakeTimers();
    render(<PossibilityField />);
    const svg = field();
    makeActive(svg as unknown as SVGSVGElement);

    expect(svg).toHaveAttribute("data-phase", "latent");
    act(() => vi.advanceTimersByTime(240));
    expect(svg).toHaveAttribute("data-phase", "awakened");
    act(() => vi.advanceTimersByTime(420));
    expect(svg).toHaveAttribute("data-phase", "formed");
    act(() => vi.advanceTimersByTime(520));
    expect(svg).toHaveAttribute("data-phase", "directed");

    act(() => {
      vi.advanceTimersByTime(5_000);
      media.set(FINE_POINTER_QUERY, false);
      media.set(FINE_POINTER_QUERY, true);
      vi.advanceTimersByTime(5_000);
    });
    expect(svg).toHaveAttribute("data-phase", "directed");
  });

  it("pauses phase time offscreen and resumes with the exact remaining delay", () => {
    vi.useFakeTimers();
    render(<PossibilityField />);
    const svg = field();
    makeActive(svg as unknown as SVGSVGElement);
    const observer = ControllableIntersectionObserver.instances.at(-1);

    act(() => vi.advanceTimersByTime(100));
    act(() => observer?.emit(svg, false));
    act(() => vi.advanceTimersByTime(2_000));
    expect(svg).toHaveAttribute("data-phase", "latent");
    expect(svg).toHaveAttribute("data-motion", "static");

    act(() => observer?.emit(svg, true));
    act(() => vi.advanceTimersByTime(139));
    expect(svg).toHaveAttribute("data-phase", "latent");
    act(() => vi.advanceTimersByTime(1));
    expect(svg).toHaveAttribute("data-phase", "awakened");
  });

  it("pauses while the document is hidden and resumes deterministically", () => {
    vi.useFakeTimers();
    render(<PossibilityField />);
    const svg = field();
    makeActive(svg as unknown as SVGSVGElement);

    act(() => vi.advanceTimersByTime(180));
    act(() => setDocumentVisible(false));
    act(() => vi.advanceTimersByTime(2_000));
    expect(svg).toHaveAttribute("data-phase", "latent");
    expect(svg).toHaveAttribute("data-motion", "static");

    act(() => setDocumentVisible(true));
    act(() => vi.advanceTimersByTime(59));
    expect(svg).toHaveAttribute("data-phase", "latent");
    act(() => vi.advanceTimersByTime(1));
    expect(svg).toHaveAttribute("data-phase", "awakened");
  });

  it("coalesces pointer input into one frame and keeps edges joined to moved nodes", () => {
    vi.useFakeTimers();
    render(<PossibilityField />);
    const svg = field() as unknown as SVGSVGElement;
    const addListener = vi.spyOn(svg, "addEventListener");
    makeActive(svg);

    expect(addListener).toHaveBeenCalledWith(
      "pointermove",
      expect.any(Function),
      { passive: true },
    );
    fireEvent.pointerMove(svg, { clientX: 120, clientY: 280 });
    fireEvent.pointerMove(svg, { clientX: 140, clientY: 280 });
    expect(frames.callbacks.size).toBe(1);
    expect(svg.querySelector('[data-node-id="seed"]')).toHaveAttribute(
      "data-offset-x",
      "0",
    );

    act(() => frames.flush());

    const seed = svg.querySelector('[data-node-id="seed"]');
    const firstEdge = svg.querySelector(
      '[data-edge][data-source="seed"]',
    );
    expect(Number(seed?.getAttribute("data-offset-x"))).not.toBe(0);

    const path = firstEdge?.getAttribute("d") ?? "";
    const [, startX, startY] =
      /^M(-?[\d.]+) (-?[\d.]+)L/.exec(path) ?? [];
    expect(Number(startX)).toBeCloseTo(Number(seed?.getAttribute("cx")), 4);
    expect(Number(startY)).toBeCloseTo(Number(seed?.getAttribute("cy")), 4);

    expect(frames.callbacks.size).toBe(1);
    for (let frameIndex = 0; frameIndex < 40; frameIndex += 1) {
      act(() => frames.flush());
    }
    expect(frames.callbacks.size).toBe(0);

    fireEvent.pointerLeave(svg);
    expect(svg.querySelector('[data-node-id="seed"]')).toHaveAttribute(
      "data-offset-x",
      "0",
    );
    expect(frames.callbacks.size).toBe(0);
  });

  it("uses a finite continuous falloff that is zero at center and radius and capped at ten", () => {
    expect(calculateNodeOffset({ x: 100, y: 100 }, { x: 100, y: 100 })).toEqual({
      x: 0,
      y: 0,
    });
    expect(calculateNodeOffset({ x: 100, y: 100 }, { x: 250, y: 100 })).toEqual({
      x: 0,
      y: 0,
    });

    const justInsideCenter = calculateNodeOffset(
      { x: 100, y: 100 },
      { x: 100.001, y: 100 },
    );
    const justInsideRadius = calculateNodeOffset(
      { x: 100, y: 100 },
      { x: 249.999, y: 100 },
    );
    const maximum = calculateNodeOffset(
      { x: 100, y: 100 },
      { x: 175, y: 100 },
    );

    expect(Math.hypot(justInsideCenter.x, justInsideCenter.y)).toBeLessThan(0.001);
    expect(Math.hypot(justInsideRadius.x, justInsideRadius.y)).toBeLessThan(0.001);
    expect(Math.hypot(maximum.x, maximum.y)).toBeCloseTo(10, 5);

    for (const offset of [
      justInsideCenter,
      justInsideRadius,
      maximum,
      calculateNodeOffset(
        { x: Number.NaN, y: 0 },
        { x: Number.POSITIVE_INFINITY, y: 0 },
      ),
    ]) {
      expect(Number.isFinite(offset.x)).toBe(true);
      expect(Number.isFinite(offset.y)).toBe(true);
      expect(Math.hypot(offset.x, offset.y)).toBeLessThanOrEqual(10);
    }
  });

  it("converts client coordinates through the SVG matrix and rejects zero-size or bad geometry", () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    setSvgGeometry(svg, {
      inverse: { a: 0.5, b: 0, c: 0, d: 0.5, e: -50, f: -25 },
    });
    expect(clientPointToSvg(svg, 200, 100)).toEqual({ x: 50, y: 25 });

    setSvgGeometry(svg, { width: 0 });
    expect(clientPointToSvg(svg, 200, 100)).toBeNull();

    setSvgGeometry(svg);
    Object.defineProperty(svg, "getScreenCTM", {
      configurable: true,
      value: () => ({ inverse: () => { throw new Error("singular"); } }),
    });
    expect(clientPointToSvg(svg, 200, 100)).toBeNull();
  });

  it("clears pointer influence and pending work when the SVG resizes", () => {
    render(<PossibilityField />);
    const svg = field() as unknown as SVGSVGElement;
    makeActive(svg);
    fireEvent.pointerMove(svg, { clientX: 140, clientY: 280 });
    act(() => frames.flush());
    expect(Number(svg.querySelector('[data-node-id="seed"]')?.getAttribute("data-offset-x"))).not.toBe(0);

    fireEvent.pointerMove(svg, { clientX: 160, clientY: 280 });
    expect(frames.callbacks.size).toBe(1);
    act(() => ControllableResizeObserver.instances.at(-1)?.emit(svg));

    expect(frames.callbacks.size).toBe(0);
    expect(svg.querySelector('[data-node-id="seed"]')).toHaveAttribute(
      "data-offset-x",
      "0",
    );
  });

  it("generates instance-safe IDs and binds each marker and gradient locally", () => {
    render(
      <>
        <PossibilityField />
        <PossibilityField />
      </>,
    );
    const fields = screen.getAllByTestId("possibility-field");
    const firstIds = [...fields[0].querySelectorAll("defs [id]")].map(
      (node) => node.id,
    );
    const secondIds = [...fields[1].querySelectorAll("defs [id]")].map(
      (node) => node.id,
    );

    expect(firstIds).not.toEqual(secondIds);
    expect(new Set([...firstIds, ...secondIds]).size).toBe(
      firstIds.length + secondIds.length,
    );
    expect(fields[0].innerHTML).toContain(`url(#${firstIds[0]})`);
    expect(fields[1].innerHTML).toContain(`url(#${secondIds[0]})`);
  });

  it("keeps the compact graph bounded and hides secondary nodes with all attached edges", () => {
    render(<PossibilityField />);
    const svg = field();
    const nodes = [...svg.querySelectorAll("[data-node]")];
    const edges = [...svg.querySelectorAll("[data-edge]")];
    const hiddenNodeIds = new Set(
      nodes
        .filter((node) => node.getAttribute("data-mobile") === "hidden")
        .map((node) => node.getAttribute("data-node-id")),
    );
    const compactNodes = nodes.filter(
      (node) => node.getAttribute("data-mobile") !== "hidden",
    );
    const compactEdges = edges.filter(
      (edge) => edge.getAttribute("data-mobile") !== "hidden",
    );

    expect(compactNodes.length).toBeGreaterThanOrEqual(5);
    expect(compactNodes.length).toBeLessThanOrEqual(7);
    expect(compactEdges.length).toBeGreaterThanOrEqual(5);
    expect(compactEdges.length).toBeLessThanOrEqual(8);

    for (const edge of edges.filter(
      (entry) => entry.getAttribute("data-mobile") === "hidden",
    )) {
      expect(
        hiddenNodeIds.has(edge.getAttribute("data-source")) ||
          hiddenNodeIds.has(edge.getAttribute("data-target")),
      ).toBe(true);
    }
  });

  it("disconnects observers, media listeners, timers, and frames on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = render(<PossibilityField />);
    const svg = field() as unknown as SVGSVGElement;
    makeActive(svg);
    fireEvent.pointerMove(svg, { clientX: 140, clientY: 280 });
    expect(frames.callbacks.size).toBe(1);
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    const intersection = ControllableIntersectionObserver.instances.at(-1);
    const resize = ControllableResizeObserver.instances.at(-1);
    unmount();

    expect(intersection?.disconnected).toBe(true);
    expect(resize?.disconnected).toBe(true);
    expect(media.listenerCount(REDUCED_QUERY)).toBe(0);
    expect(media.listenerCount(FINE_POINTER_QUERY)).toBe(0);
    expect(frames.callbacks.size).toBe(0);
    expect(frames.cancelled.length).toBeGreaterThan(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is decorative, unfocusable, and exposes two high-contrast directions", () => {
    render(<PossibilityField />);
    const svg = field();
    const directions = svg.querySelectorAll("[data-direction]");
    const baseEdges = svg.querySelectorAll(
      "[data-edge]:not([data-direction])",
    );

    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg).not.toHaveAttribute("tabindex");
    expect(directions).toHaveLength(2);
    for (const direction of directions) {
      expect(direction).toHaveAttribute("stroke", "var(--foreground)");
      expect(direction).toHaveAttribute("marker-end");
    }
    for (const edge of baseEdges) {
      expect(edge).toHaveAttribute("stroke", "var(--muted)");
      expect(Number(edge.getAttribute("opacity"))).toBeGreaterThanOrEqual(0.72);
    }
  });
});
