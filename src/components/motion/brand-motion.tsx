"use client";

import {
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useReducedMotion } from "motion/react";
import { AnimatedBeam } from "@/components/magicui/animated-beam";
import { BorderBeam } from "@/components/magicui/border-beam";
import { TextAnimate } from "@/components/magicui/text-animate";
import { TextReveal } from "@/components/magicui/text-reveal";
import { cn } from "@/lib/utils";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const DESKTOP_FINE_QUERY =
  "(min-width: 48rem) and (hover:hover) and (pointer:fine)";
const XL_FINE_QUERY =
  "(min-width: 80rem) and (hover:hover) and (pointer:fine)";

const heroHeadingClassName =
  "mt-3 min-w-0 max-w-[9ch] break-words text-[clamp(2rem,14vw,5.75rem)] font-medium leading-[0.92] tracking-[-0.055em] min-[360px]:mt-5 min-[360px]:leading-[0.88] min-[360px]:tracking-[-0.065em] xl:text-[clamp(6.5rem,8vw,8.5rem)] [@media(max-height:32rem)]:mt-1! [@media(max-height:32rem)]:text-[clamp(2rem,8vw,3.25rem)]! [@media(max-height:32rem)]:leading-[0.88]!";
const thesisHeadingClassName =
  "max-w-5xl [overflow-wrap:anywhere] text-4xl font-medium leading-[1.02] tracking-[-0.035em] max-[359px]:text-3xl sm:text-6xl";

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

function useInViewport<T extends Element>(
  ref: React.RefObject<T | null>,
): boolean | null {
  const [inView, setInView] = useState<boolean | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof window.IntersectionObserver !== "function") return;
    const observer = new window.IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return inView;
}

function useMotionCapability<T extends Element>(
  ref: React.RefObject<T | null>,
  pointerQuery = DESKTOP_FINE_QUERY,
) {
  const reducedByMotion = useReducedMotion();
  const reducedByMedia = useLiveMediaQuery(REDUCED_MOTION_QUERY);
  const desktopFine = useLiveMediaQuery(pointerQuery);
  const visible = useDocumentVisible();
  const inView = useInViewport(ref);

  return (
    reducedByMotion !== true &&
    reducedByMedia === false &&
    desktopFine === true &&
    visible === true &&
    inView === true
  );
}

function useFinitePass<T extends Element>(
  ref: React.RefObject<T | null>,
  durationMs: number,
  pointerQuery = DESKTOP_FINE_QUERY,
) {
  const capable = useMotionCapability(ref, pointerQuery);
  const [phase, setPhase] = useState<"idle" | "running" | "settled">("idle");
  const running = capable && phase === "running";

  useEffect(() => {
    if (phase === "settled") return;

    if (!capable) {
      if (phase === "running") {
        let pending = true;
        queueMicrotask(() => {
          if (pending) setPhase("settled");
        });
        return () => {
          pending = false;
        };
      }
      return;
    }

    if (phase === "idle") {
      let pending = true;
      queueMicrotask(() => {
        if (pending) setPhase("running");
      });
      return () => {
        pending = false;
      };
    }

    const timer = window.setTimeout(() => setPhase("settled"), durationMs);
    return () => window.clearTimeout(timer);
  }, [capable, durationMs, phase]);

  return { running, completed: phase === "settled" };
}

export function BrandHeroHeading() {
  const wrapper = useRef<HTMLDivElement>(null);
  const { running } = useFinitePass(wrapper, 820);
  const copy = "The future needs creators.";

  return (
    <div ref={wrapper}>
      <h1
        data-motion={running ? "active" : "static"}
        aria-label={copy}
        className={cn("relative", heroHeadingClassName)}
      >
        <span data-hero-heading-base>{copy}</span>
        {running ? (
          <TextAnimate once duration={0.72}>
            {copy}
          </TextAnimate>
        ) : null}
      </h1>
    </div>
  );
}

export function BrandThesisReveal() {
  const wrapper = useRef<HTMLDivElement>(null);
  const capable = useMotionCapability(wrapper);
  const copy = "The Imagination Gap";

  return (
    <div
      ref={wrapper}
      data-testid="brand-thesis-reveal"
      data-motion={capable ? "active" : "static"}
      className="relative"
    >
      <h2
        data-motion={capable ? "active" : "static"}
        aria-label={copy}
        className={cn("relative", thesisHeadingClassName)}
      >
        <span data-thesis-heading-base>{copy}</span>
        {capable ? (
          <TextReveal
            className="pointer-events-none absolute inset-0"
            textClassName="flex flex-wrap"
          >
            {copy}
          </TextReveal>
        ) : null}
      </h2>
    </div>
  );
}

export function BrandProcessBeam({ children }: PropsWithChildren) {
  const container = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const { running } = useFinitePass(container, 2_000, XL_FINE_QUERY);

  return (
    <div
      ref={container}
      data-testid="brand-process-beam"
      data-motion={running ? "active" : "static"}
      className="relative mt-12 md:mt-16"
    >
      <div
        data-testid="process-static-connector"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-px bg-primary/28 xl:inset-x-0 xl:top-0 xl:h-px xl:w-auto"
      />
      <span
        ref={start}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 size-px"
      />
      <span
        ref={end}
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 size-px"
      />
      {running ? (
        <AnimatedBeam
          containerRef={container}
          fromRef={start}
          toRef={end}
          duration={1.8}
          repeat={0}
          pathColor="var(--border)"
          gradientStartColor="var(--primary)"
          gradientStopColor="var(--ion)"
          className="z-20"
        />
      ) : null}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function ApplicationBoundary({
  children,
  className,
}: PropsWithChildren<{ className?: string }>) {
  const boundary = useRef<HTMLDivElement>(null);
  const { running } = useFinitePass(boundary, 1_700);

  return (
    <div
      ref={boundary}
      data-testid="application-boundary"
      data-motion={running ? "active" : "static"}
      className={cn("relative isolate overflow-hidden", className)}
    >
      {running ? (
        <BorderBeam
          duration={1.55}
          repeat={0}
          colorFrom="var(--primary)"
          colorTo="var(--ion)"
        />
      ) : null}
      <div
        data-testid="application-boundary-content"
        className="relative z-10"
      >
        {children}
      </div>
    </div>
  );
}
