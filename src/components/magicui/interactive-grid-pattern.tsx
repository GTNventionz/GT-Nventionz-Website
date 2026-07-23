"use client";

import { useEffect, useId, useRef, type SVGProps } from "react";
import { motion, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";

export const INTERACTIVE_GRID_BASE_ALPHA = 0.04;
export const INTERACTIVE_GRID_HIGHLIGHT_ALPHA = 0.12;

interface InteractiveGridPatternProps extends SVGProps<SVGSVGElement> {
  width?: number;
  height?: number;
  influenceRadius?: number;
  inactivityMs?: number;
}

/**
 * Adapted from Magic UI Interactive Grid Pattern.
 *
 * The upstream React cell array is replaced with two repeated SVG patterns.
 * Pointer input updates MotionValues through one coalesced animation frame, so
 * movement never causes a React render.
 */
export function InteractiveGridPattern({
  width = 48,
  height = 48,
  influenceRadius = 170,
  inactivityMs = 1_200,
  className,
  ...props
}: InteractiveGridPatternProps) {
  const instanceId = useId().replaceAll(":", "");
  const pointerX = useMotionValue(-1000);
  const pointerY = useMotionValue(-1000);
  const highlight = useRef<SVGRadialGradientElement>(null);
  const latestPoint = useRef({ x: -1000, y: -1000 });
  const frame = useRef<number | null>(null);
  const inactivity = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clear = () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
      if (inactivity.current !== null) {
        clearTimeout(inactivity.current);
        inactivity.current = null;
      }
      latestPoint.current = { x: -1000, y: -1000 };
      pointerX.set(-1000);
      pointerY.set(-1000);
      highlight.current?.setAttribute("cx", "-1000");
      highlight.current?.setAttribute("cy", "-1000");
    };

    const move = (event: PointerEvent) => {
      latestPoint.current = { x: event.clientX, y: event.clientY };
      if (frame.current !== null) return;

      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        pointerX.set(latestPoint.current.x);
        pointerY.set(latestPoint.current.y);
        highlight.current?.setAttribute("cx", String(latestPoint.current.x));
        highlight.current?.setAttribute("cy", String(latestPoint.current.y));
        if (inactivity.current !== null) clearTimeout(inactivity.current);
        inactivity.current = setTimeout(clear, inactivityMs);
      });
    };

    const leaveViewport = (event: MouseEvent) => {
      if (event.relatedTarget === null) clear();
    };
    const visibility = () => {
      if (document.visibilityState !== "visible") clear();
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", clear);
    document.documentElement.addEventListener("mouseout", leaveViewport);
    document.addEventListener("visibilitychange", visibility);

    return () => {
      clear();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", clear);
      document.documentElement.removeEventListener("mouseout", leaveViewport);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [inactivityMs, pointerX, pointerY]);

  const basePatternId = `ambient-grid-base-${instanceId}`;
  const maskPatternId = `ambient-grid-mask-pattern-${instanceId}`;
  const maskId = `ambient-grid-mask-${instanceId}`;
  const highlightId = `ambient-grid-highlight-${instanceId}`;

  return (
    <svg
      data-testid="interactive-grid-pattern"
      aria-hidden="true"
      focusable="false"
      width="100%"
      height="100%"
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
      {...props}
    >
      <defs>
        <pattern
          id={basePatternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${width} 0H0V${height}`}
            fill="none"
            stroke="var(--ion)"
            strokeOpacity={INTERACTIVE_GRID_BASE_ALPHA}
            vectorEffect="non-scaling-stroke"
          />
        </pattern>
        <pattern
          id={maskPatternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${width} 0H0V${height}`}
            fill="none"
            stroke="white"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
        </pattern>
        <mask id={maskId}>
          <rect width="100%" height="100%" fill={`url(#${maskPatternId})`} />
        </mask>
        <motion.radialGradient
          ref={highlight}
          data-grid-highlight
          id={highlightId}
          gradientUnits="userSpaceOnUse"
          cx={pointerX}
          cy={pointerY}
          r={influenceRadius}
        >
          <stop
            offset="0"
            stopColor="var(--ion)"
            stopOpacity={INTERACTIVE_GRID_HIGHLIGHT_ALPHA}
          />
          <stop offset=".58" stopColor="var(--ion)" stopOpacity=".045" />
          <stop offset="1" stopColor="var(--ion)" stopOpacity="0" />
        </motion.radialGradient>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${basePatternId})`} />
      <rect
        width="100%"
        height="100%"
        fill={`url(#${highlightId})`}
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}
