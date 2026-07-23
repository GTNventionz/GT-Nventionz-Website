"use client";

import { useRef, type ComponentPropsWithoutRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface TextRevealProps extends ComponentPropsWithoutRef<"span"> {
  children: string;
  geometryClassName?: string;
  textClassName?: string;
}

interface WordProps {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
}

function Word({ children, progress, range }: WordProps) {
  const opacity = useTransform(progress, range, [0, 0.58]);

  return (
    <motion.span
      className="me-[0.24em] inline-block text-ion"
      style={{ opacity }}
    >
      {children}
    </motion.span>
  );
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
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 78%", "end 34%"],
  });
  const words = children.trim().split(/\s+/);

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
          const start = index / words.length;
          const end = Math.min(1, start + 1.5 / words.length);
          return (
            <Word
              key={`${word}-${index}`}
              progress={scrollYProgress}
              range={[start, end]}
            >
              {word}
            </Word>
          );
        })}
      </span>
    </span>
  );
}
