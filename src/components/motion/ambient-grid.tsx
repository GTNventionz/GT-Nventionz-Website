"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import type { InteractiveGridPatternProps } from "@/components/magicui/interactive-grid-pattern";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const FINE_POINTER_QUERY = "(hover:hover) and (pointer:fine)";

export const GRID_LAYER_OPACITY = 1;
// Keep these audited values in sync with InteractiveGridPattern. Duplicating
// two numbers here prevents the decorative module from entering initial JS.
export const GRID_BASE_ALPHA = 0.04;
export const GRID_HIGHLIGHT_ALPHA = 0.12;
export const GRID_EFFECTIVE_CENTER_ALPHA =
  1 -
  (1 - GRID_BASE_ALPHA * GRID_LAYER_OPACITY) *
    (1 - GRID_HIGHLIGHT_ALPHA * GRID_LAYER_OPACITY);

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
  const reducedByMedia = useLiveMediaQuery(REDUCED_MOTION_QUERY);
  const finePointer = useLiveMediaQuery(FINE_POINTER_QUERY);
  const visible = useDocumentVisible();
  const eligible =
    reducedByMedia === false &&
    finePointer === true &&
    visible === true;
  const [InteractiveGridPattern, setInteractiveGridPattern] =
    useState<ComponentType<InteractiveGridPatternProps> | null>(null);
  const loadFailed = useRef(false);

  useEffect(() => {
    if (!eligible) {
      loadFailed.current = false;
      return;
    }
    if (loadFailed.current || InteractiveGridPattern) return;
    let current = true;

    void import("@/components/magicui/interactive-grid-pattern")
      .then((module) => {
        if (current) {
          setInteractiveGridPattern(() => module.InteractiveGridPattern);
        }
      })
      .catch(() => {
        if (current) loadFailed.current = true;
      });

    return () => {
      current = false;
    };
  }, [eligible, InteractiveGridPattern]);

  const active = eligible && Boolean(InteractiveGridPattern);

  return (
    <div
      data-testid="ambient-grid"
      data-motion={active ? "active" : "static"}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black,transparent_94%)]"
      style={{ opacity: GRID_LAYER_OPACITY }}
    >
      {active && InteractiveGridPattern ? (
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
