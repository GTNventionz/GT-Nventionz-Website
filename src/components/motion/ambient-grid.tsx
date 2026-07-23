"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  INTERACTIVE_GRID_BASE_ALPHA,
  INTERACTIVE_GRID_HIGHLIGHT_ALPHA,
  InteractiveGridPattern,
} from "@/components/magicui/interactive-grid-pattern";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const FINE_POINTER_QUERY = "(hover:hover) and (pointer:fine)";

export const GRID_LAYER_OPACITY = 1;
export const GRID_BASE_ALPHA = INTERACTIVE_GRID_BASE_ALPHA;
export const GRID_HIGHLIGHT_ALPHA = INTERACTIVE_GRID_HIGHLIGHT_ALPHA;
export const GRID_EFFECTIVE_CENTER_ALPHA =
  1 -
  (1 - INTERACTIVE_GRID_BASE_ALPHA * GRID_LAYER_OPACITY) *
    (1 - INTERACTIVE_GRID_HIGHLIGHT_ALPHA * GRID_LAYER_OPACITY);

function useLiveMediaQuery(query: string): boolean | null {
  const [matches, setMatches] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(query);
    const update = (event?: MediaQueryListEvent) =>
      setMatches(event?.matches ?? media.matches);

    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

function useDocumentVisible(): boolean | null {
  const [visible, setVisible] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return visible;
}

export function AmbientGrid() {
  const reducedByMotion = useReducedMotion();
  const reducedByMedia = useLiveMediaQuery(REDUCED_MOTION_QUERY);
  const finePointer = useLiveMediaQuery(FINE_POINTER_QUERY);
  const visible = useDocumentVisible();
  const active =
    reducedByMotion !== true &&
    reducedByMedia === false &&
    finePointer === true &&
    visible === true;

  return (
    <div
      data-testid="ambient-grid"
      data-motion={active ? "active" : "static"}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black,transparent_94%)]"
      style={{ opacity: GRID_LAYER_OPACITY }}
    >
      {active ? (
        <InteractiveGridPattern />
      ) : (
        <div
          data-testid="static-grid-pattern"
          className="absolute inset-0 bg-[linear-gradient(to_right,color-mix(in_srgb,var(--ion)_4%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_srgb,var(--ion)_4%,transparent)_1px,transparent_1px)] bg-[size:48px_48px]"
        />
      )}
    </div>
  );
}
