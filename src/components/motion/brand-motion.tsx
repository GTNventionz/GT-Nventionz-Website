"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ExoticComponent,
  type PropsWithChildren,
  type RefObject,
} from "react";
import type { AnimatedBeamProps } from "@/components/magicui/animated-beam";
import type { BorderBeamProps } from "@/components/magicui/border-beam";
import type { TextAnimateProps } from "@/components/magicui/text-animate";
import type { TextRevealProps } from "@/components/magicui/text-reveal";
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

const loadAnimatedBeam = () =>
  import("@/components/magicui/animated-beam").then(
    (module) => module.AnimatedBeam,
  );
const loadBorderBeam = () =>
  import("@/components/magicui/border-beam").then(
    (module) => module.BorderBeam,
  );
const loadTextAnimate = () =>
  import("@/components/magicui/text-animate").then(
    (module) => module.TextAnimate,
  );
const loadTextReveal = () =>
  import("@/components/magicui/text-reveal").then(
    (module) => module.TextReveal,
  );

type DeferredComponent<Props> =
  | ComponentType<Props>
  | ExoticComponent<Props>;

function RenderTextAnimate({
  Component,
  copy,
}: {
  Component: DeferredComponent<TextAnimateProps>;
  copy: string;
}) {
  return (
    <Component once duration={0.72}>
      {copy}
    </Component>
  );
}

function RenderTextReveal({
  Component,
  copy,
}: {
  Component: DeferredComponent<TextRevealProps>;
  copy: string;
}) {
  return (
    <Component
      className="pointer-events-none absolute inset-0"
      textClassName="flex flex-wrap"
    >
      {copy}
    </Component>
  );
}

function RenderAnimatedBeam({
  Component,
  containerRef,
  fromRef,
  toRef,
}: {
  Component: DeferredComponent<AnimatedBeamProps>;
  containerRef: RefObject<HTMLDivElement | null>;
  fromRef: RefObject<HTMLSpanElement | null>;
  toRef: RefObject<HTMLSpanElement | null>;
}) {
  return (
    <Component
      containerRef={containerRef}
      fromRef={fromRef}
      toRef={toRef}
      duration={1.8}
      repeat={0}
      pathColor="var(--border)"
      gradientStartColor="var(--primary)"
      gradientStopColor="var(--ion)"
      className="z-20"
    />
  );
}

function RenderBorderBeam({
  Component,
}: {
  Component: DeferredComponent<BorderBeamProps>;
}) {
  return (
    <Component
      duration={1.55}
      repeat={0}
      colorFrom="var(--primary)"
      colorTo="var(--ion)"
    />
  );
}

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
  ref: RefObject<T | null>,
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
  ref: RefObject<T | null>,
  pointerQuery = DESKTOP_FINE_QUERY,
) {
  const reducedByMedia = useLiveMediaQuery(REDUCED_MOTION_QUERY);
  const desktopFine = useLiveMediaQuery(pointerQuery);
  const visible = useDocumentVisible();
  const inView = useInViewport(ref);

  return (
    reducedByMedia === false &&
    desktopFine === true &&
    visible === true &&
    inView === true
  );
}

function useDeferredComponent<Props>(
  enabled: boolean,
  load: () => Promise<DeferredComponent<Props>>,
) {
  const [Component, setComponent] =
    useState<DeferredComponent<Props> | null>(null);
  const failed = useRef(false);

  useEffect(() => {
    if (!enabled) {
      failed.current = false;
      return;
    }
    if (failed.current || Component) return;
    let current = true;

    void load()
      .then((loaded) => {
        if (current) setComponent(() => loaded);
      })
      .catch(() => {
        if (current) failed.current = true;
      });

    return () => {
      current = false;
    };
  }, [Component, enabled, load]);

  return Component;
}

function useFinitePass(
  capable: boolean,
  durationMs: number,
) {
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
  const capable = useMotionCapability(wrapper);
  const TextAnimate =
    useDeferredComponent<TextAnimateProps>(capable, loadTextAnimate);
  const { running } = useFinitePass(capable && Boolean(TextAnimate), 820);
  const copy = "The future needs ambitious creators.";

  return (
    <div ref={wrapper}>
      <h1
        data-motion={running ? "active" : "static"}
        aria-label={copy}
        className={cn("relative", heroHeadingClassName)}
      >
        <span data-hero-heading-base>{copy}</span>
        {running && TextAnimate ? (
          <RenderTextAnimate Component={TextAnimate} copy={copy} />
        ) : null}
      </h1>
    </div>
  );
}

export function BrandThesisReveal() {
  const wrapper = useRef<HTMLDivElement>(null);
  const capable = useMotionCapability(wrapper);
  const TextReveal =
    useDeferredComponent<TextRevealProps>(capable, loadTextReveal);
  const active = capable && Boolean(TextReveal);
  const copy = "The Imagination Gap";

  return (
    <div
      ref={wrapper}
      data-testid="brand-thesis-reveal"
      data-motion={active ? "active" : "static"}
      className="relative"
    >
      <h2
        data-motion={active ? "active" : "static"}
        aria-label={copy}
        className={cn("relative", thesisHeadingClassName)}
      >
        <span data-thesis-heading-base>{copy}</span>
        {active && TextReveal ? (
          <RenderTextReveal Component={TextReveal} copy={copy} />
        ) : null}
      </h2>
    </div>
  );
}

export function BrandProcessBeam({ children }: PropsWithChildren) {
  const container = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const capable = useMotionCapability(container, XL_FINE_QUERY);
  const AnimatedBeam =
    useDeferredComponent<AnimatedBeamProps>(capable, loadAnimatedBeam);
  const { running } = useFinitePass(capable && Boolean(AnimatedBeam), 2_000);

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
      {running && AnimatedBeam ? (
        <RenderAnimatedBeam
          Component={AnimatedBeam}
          containerRef={container}
          fromRef={start}
          toRef={end}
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
  const capable = useMotionCapability(boundary);
  const BorderBeam =
    useDeferredComponent<BorderBeamProps>(capable, loadBorderBeam);
  const { running } = useFinitePass(capable && Boolean(BorderBeam), 1_700);

  return (
    <div
      ref={boundary}
      data-testid="application-boundary"
      data-motion={running ? "active" : "static"}
      className={cn("relative isolate overflow-hidden", className)}
    >
      {running && BorderBeam ? (
        <RenderBorderBeam Component={BorderBeam} />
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
