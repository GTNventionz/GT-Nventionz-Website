"use client";

import { useEffect, useId, useState, type RefObject } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AnimatedBeamProps {
  className?: string;
  containerRef: RefObject<HTMLElement | null>;
  fromRef: RefObject<HTMLElement | null>;
  toRef: RefObject<HTMLElement | null>;
  duration?: number;
  repeat?: number;
  pathColor?: string;
  pathWidth?: number;
  pathOpacity?: number;
  gradientStartColor?: string;
  gradientStopColor?: string;
}

/**
 * Adapted from Magic UI Animated Beam.
 *
 * The GT Nventionz variant defaults to a finite pass and tears its geometry
 * observer down as soon as its owning wrapper unmounts it.
 */
export function AnimatedBeam({
  className,
  containerRef,
  fromRef,
  toRef,
  duration = 1.8,
  repeat = 0,
  pathColor = "var(--border)",
  pathWidth = 1.5,
  pathOpacity = 0.52,
  gradientStartColor = "var(--primary)",
  gradientStopColor = "var(--ion)",
}: AnimatedBeamProps) {
  const gradientId = useId().replaceAll(":", "");
  const [path, setPath] = useState("");
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const update = () => {
      const container = containerRef.current;
      const from = fromRef.current;
      const to = toRef.current;
      if (!container || !from || !to) return;

      const bounds = container.getBoundingClientRect();
      const start = from.getBoundingClientRect();
      const end = to.getBoundingClientRect();
      const startX = start.left - bounds.left + start.width / 2;
      const startY = start.top - bounds.top + start.height / 2;
      const endX = end.left - bounds.left + end.width / 2;
      const endY = end.top - bounds.top + end.height / 2;

      setDimensions({ width: bounds.width, height: bounds.height });
      setPath(`M ${startX},${startY} L ${endX},${endY}`);
    };

    const observer = new ResizeObserver(update);
    if (containerRef.current) observer.observe(containerRef.current);
    update();
    return () => observer.disconnect();
  }, [containerRef, fromRef, toRef]);

  return (
    <svg
      data-testid="animated-beam"
      data-repeat={repeat}
      aria-hidden="true"
      focusable="false"
      fill="none"
      width={dimensions.width}
      height={dimensions.height}
      viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
      className={cn(
        "pointer-events-none absolute inset-0 hidden size-full xl:block",
        className,
      )}
    >
      <path
        d={path}
        stroke={pathColor}
        strokeWidth={pathWidth}
        strokeOpacity={pathOpacity}
        strokeLinecap="round"
      />
      <motion.path
        d={path}
        pathLength={1}
        stroke={`url(#${gradientId})`}
        strokeWidth={pathWidth + 0.5}
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: [0, 1], opacity: [0, 1, 0] }}
        transition={{
          duration,
          repeat,
          ease: [0.16, 1, 0.3, 1],
          times: [0, 0.22, 1],
        }}
      />
      <defs>
        <linearGradient id={gradientId} x1="0" x2="1">
          <stop stopColor={gradientStartColor} />
          <stop offset=".72" stopColor={gradientStopColor} />
          <stop offset="1" stopColor={gradientStopColor} stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
