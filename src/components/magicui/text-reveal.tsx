"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

export interface TextRevealProps extends ComponentPropsWithoutRef<"span"> {
  children: string;
  geometryClassName?: string;
  textClassName?: string;
}

/**
 * Adapted from Magic UI Text Reveal.
 *
 * Geometry and typography are independent hooks. The reveal follows its
 * existing section range and adds no artificial height or clipping container.
 */
export function TextReveal({
  children,
  className,
  geometryClassName,
  textClassName,
  ...props
}: TextRevealProps) {
  const sectionRef = useRef<HTMLSpanElement>(null);
  const words = children.trim().split(/\s+/);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let frame: number | null = null;

    const update = () => {
      frame = null;
      const bounds = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const progress = Math.min(
        1,
        Math.max(
          0,
          (viewportHeight * 0.78 - bounds.top) /
            Math.max(1, bounds.height + viewportHeight * 0.44),
        ),
      );
      const revealWords =
        section.querySelectorAll<HTMLElement>("[data-reveal-word]");

      revealWords.forEach((word, index) => {
        const start = index / revealWords.length;
        const end = Math.min(1, start + 1.5 / revealWords.length);
        const localProgress = Math.min(
          1,
          Math.max(0, (progress - start) / Math.max(0.001, end - start)),
        );
        word.style.opacity = String(localProgress * 0.58);
      });
    };

    const schedule = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    schedule();

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [children]);

  return (
    <span
      ref={sectionRef}
      data-testid="text-reveal"
      aria-hidden="true"
      className={cn("relative", geometryClassName, className)}
      {...props}
    >
      <span className={cn("flex flex-wrap", textClassName)}>
        {words.map((word, index) => {
          return (
            <span
              key={`${word}-${index}`}
              data-reveal-word
              className="me-[0.24em] inline-block text-ion"
              style={{ opacity: 0 }}
            >
              {word}
            </span>
          );
        })}
      </span>
    </span>
  );
}
