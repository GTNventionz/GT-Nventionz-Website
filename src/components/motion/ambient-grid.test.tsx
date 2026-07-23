import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AmbientGrid,
  GRID_BASE_ALPHA,
  GRID_HIGHLIGHT_ALPHA,
  GRID_LAYER_OPACITY,
} from "./ambient-grid";
import {
  INTERACTIVE_GRID_BASE_ALPHA,
  INTERACTIVE_GRID_HIGHLIGHT_ALPHA,
} from "@/components/magicui/interactive-grid-pattern";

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

class ControllableFrames {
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
    const queued = [...this.callbacks.values()];
    this.callbacks.clear();
    for (const callback of queued) callback(16);
  }
}

let media: ControllableMedia;
let frames: ControllableFrames;
let documentVisible = true;

function setVisible(visible: boolean) {
  documentVisible = visible;
  document.dispatchEvent(new Event("visibilitychange"));
}

function relativeLuminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4,
    );
  if (!channels || channels.length !== 3) throw new Error("Invalid colour");
  return (
    channels[0] * 0.2126 +
    channels[1] * 0.7152 +
    channels[2] * 0.0722
  );
}

function contrastRatio(first: string, second: string) {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function composite(foreground: string, background: string, opacity: number) {
  const front = foreground
    .slice(1)
    .match(/.{2}/g)
    ?.map((channel) => Number.parseInt(channel, 16));
  const back = background
    .slice(1)
    .match(/.{2}/g)
    ?.map((channel) => Number.parseInt(channel, 16));
  if (!front || !back) throw new Error("Invalid colour");
  return `#${front
    .map((channel, index) =>
      Math.round(channel * opacity + back[index] * (1 - opacity))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

async function activateGrid() {
  act(() => {
    media.set(REDUCED_QUERY, false);
    media.set(FINE_POINTER_QUERY, true);
  });
  await waitFor(() =>
    expect(screen.getByTestId("ambient-grid")).toHaveAttribute(
      "data-motion",
      "active",
    ),
  );
}

beforeEach(() => {
  media = new ControllableMedia();
  frames = new ControllableFrames();
  documentVisible = true;

  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (documentVisible ? "visible" : "hidden"),
  });
  window.matchMedia = media.matchMedia;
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

describe("AmbientGrid", () => {
  it("keeps the deferred pattern alpha contract in sync", () => {
    expect(GRID_BASE_ALPHA).toBe(INTERACTIVE_GRID_BASE_ALPHA);
    expect(GRID_HIGHLIGHT_ALPHA).toBe(INTERACTIVE_GRID_HIGHLIGHT_ALPHA);
  });

  it("starts static and stays static for reduced or coarse input", async () => {
    render(<AmbientGrid />);

    const grid = screen.getByTestId("ambient-grid");
    expect(grid).toHaveAttribute("data-motion", "static");
    expect(grid).toHaveAttribute("aria-hidden", "true");
    expect(grid).toHaveClass("pointer-events-none", "fixed", "inset-0", "z-0");
    expect(screen.getByTestId("static-grid-pattern")).toBeInTheDocument();

    act(() => media.set(REDUCED_QUERY, true));
    await waitFor(() => expect(grid).toHaveAttribute("data-motion", "static"));
    expect(screen.queryByTestId("interactive-grid-pattern")).not.toBeInTheDocument();

    act(() => {
      media.set(REDUCED_QUERY, false);
      media.set(FINE_POINTER_QUERY, false);
    });
    await waitFor(() => expect(grid).toHaveAttribute("data-motion", "static"));
    expect(screen.queryByTestId("interactive-grid-pattern")).not.toBeInTheDocument();
  });

  it("uses at most two patterns and three rects without a cell array", async () => {
    render(<AmbientGrid />);
    await activateGrid();

    const svg = screen.getByTestId("interactive-grid-pattern");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg.querySelectorAll("pattern")).toHaveLength(2);
    expect(svg.querySelectorAll("rect").length).toBeLessThanOrEqual(3);
    expect(svg.querySelectorAll("[data-grid-cell]")).toHaveLength(0);
  });

  it("coalesces pointer movement into one passive frame using the latest point", async () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    render(<AmbientGrid />);
    await activateGrid();

    expect(addSpy).toHaveBeenCalledWith(
      "pointermove",
      expect.any(Function),
      { passive: true },
    );
    const svg = screen.getByTestId("interactive-grid-pattern");
    const highlight = svg.querySelector("[data-grid-highlight]");
    const svgBefore = svg;

    fireEvent.pointerMove(window, { clientX: 40, clientY: 60 });
    fireEvent.pointerMove(window, { clientX: 140, clientY: 160 });

    expect(frames.callbacks.size).toBe(1);
    act(() => frames.flush());
    expect(screen.getByTestId("interactive-grid-pattern")).toBe(svgBefore);
    expect(highlight).toHaveAttribute("cx", "140");
    expect(highlight).toHaveAttribute("cy", "160");
    expect(frames.callbacks.size).toBe(0);
  });

  it("clears on viewport exit, blur, inactivity, hidden state, media change, and unmount", async () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<AmbientGrid />);
    await activateGrid();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const highlight = () =>
      screen
        .getByTestId("interactive-grid-pattern")
        .querySelector("[data-grid-highlight]");

    fireEvent.pointerMove(window, { clientX: 80, clientY: 90 });
    act(() => frames.flush());
    expect(highlight()).toHaveAttribute("cx", "80");

    fireEvent.mouseOut(document.documentElement, { relatedTarget: null });
    expect(highlight()).toHaveAttribute("cx", "-1000");

    fireEvent.pointerMove(window, { clientX: 90, clientY: 100 });
    act(() => frames.flush());
    fireEvent(window, new Event("blur"));
    expect(highlight()).toHaveAttribute("cx", "-1000");

    fireEvent.pointerMove(window, { clientX: 100, clientY: 110 });
    act(() => frames.flush());
    act(() => vi.advanceTimersByTime(1_500));
    expect(highlight()).toHaveAttribute("cx", "-1000");

    fireEvent.pointerMove(window, { clientX: 110, clientY: 120 });
    act(() => frames.flush());
    act(() => setVisible(false));
    expect(screen.getByTestId("ambient-grid")).toHaveAttribute(
      "data-motion",
      "static",
    );
    expect(screen.queryByTestId("interactive-grid-pattern")).not.toBeInTheDocument();

    act(() => {
      setVisible(true);
      media.set(FINE_POINTER_QUERY, true);
    });
    expect(screen.getByTestId("ambient-grid")).toHaveAttribute(
      "data-motion",
      "active",
    );
    fireEvent.pointerMove(window, { clientX: 120, clientY: 130 });
    expect(frames.callbacks.size).toBe(1);
    act(() => media.set(FINE_POINTER_QUERY, false));
    expect(screen.getByTestId("ambient-grid")).toHaveAttribute(
      "data-motion",
      "static",
    );
    expect(frames.callbacks.size).toBe(0);

    unmount();
    expect(removeSpy).toHaveBeenCalledWith(
      "pointermove",
      expect.any(Function),
    );
    expect(media.listenerCount(REDUCED_QUERY)).toBe(0);
    expect(media.listenerCount(FINE_POINTER_QUERY)).toBe(0);
  });

  it.each([
    {
      theme: "Porcelain Cobalt",
      background: "#f4f7fb",
      ion: "#4d88ff",
      muted: "#53647d",
    },
    {
      theme: "Midnight Cobalt",
      background: "#030b19",
      ion: "#4d88ff",
      muted: "#9fb0ca",
    },
  ])("keeps ordered base and highlight compositing readable in $theme", ({
    background,
    ion,
    muted,
  }) => {
    const base = composite(
      ion,
      background,
      GRID_BASE_ALPHA * GRID_LAYER_OPACITY,
    );
    const center = composite(
      ion,
      base,
      GRID_HIGHLIGHT_ALPHA * GRID_LAYER_OPACITY,
    );

    expect(GRID_HIGHLIGHT_ALPHA).toBeLessThanOrEqual(0.21);
    expect(GRID_LAYER_OPACITY * GRID_HIGHLIGHT_ALPHA).toBeLessThanOrEqual(0.21);
    expect(contrastRatio(muted, center)).toBeGreaterThanOrEqual(4.5);
  });
});
