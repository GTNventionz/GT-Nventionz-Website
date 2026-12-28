"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { LoadingMark } from "./loading-mark";
import { startColumn } from "./column";
import { hoverAt, startHover } from "./hover";
import { artwork, INTRO_PACE, startStudio } from "./studio";
import { writeQuestion } from "./write-question";
import type { startPortal } from "../portal/portal";
import { BEATS, END } from "../portal/timeline";
import styles from "./creators.module.css";

// Fixed points in the same 1254-unit space as the painting. Cluster them
// around the shoulders of the glass, with fewer lights at the brass base.
function makeLights() {
  let seed = 41;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  return [0, 1, 2].map(depth => Array.from({ length: 34 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const y = 52 + random() * 1070;
    const edge = 492 - Math.max(0, 274 - y) * .35 - Math.min(280, Math.max(0, y - 385) * .51);
    const gap = 32 + depth * 92 + random() * (90 + depth * 66);
    const crown = i < 6;
    return {
      x: Math.round(627 + side * (crown ? random() * 483 : edge + gap)),
      y: Math.round(crown ? -random() * (54 + depth * 75) : y),
      radius: 8 + Math.round(random() ** 2 * 24) + (i % 10 === 0 ? 13 : 0),
      opacity: .53 + random() * .47,
      delay: -random() * 8,
    };
  }));
}
const lights = makeLights();
const NEAR = 100; // left of this, a light would come to rest on the words

function Atmosphere() {
  const glow = useId();
  const outside = useId();
  return (
    <div aria-hidden="true" className={styles.atmosphere}>
      <svg className={styles.aura} viewBox="-1254 -314 3762 1881">
        <defs>
          <radialGradient id={glow}>
            <stop stopColor="#fffad5" />
            <stop offset=".10" stopColor="#ffe99c" />
            <stop offset=".16" stopColor="#ffc249" stopOpacity=".78" />
            <stop offset=".26" stopColor="#ffa522" stopOpacity=".32" />
            <stop offset=".58" stopColor="#ff951f" stopOpacity=".09" />
            <stop offset="1" stopColor="#ff9417" stopOpacity="0" />
          </radialGradient>
          <clipPath id={outside}>
            <path clipRule="evenodd" d="M-1254 -314H2508V1567H-1254Z
              M622 16C401 16 237 55 179 96C75 167 91 431 215 602
              C317 759 372 853 377 930L393 1092Q623 1354 861 1092L873 930
              C879 847 945 744 1044 584C1140 423 1162 191 1075 107Q975 16 622 16Z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${outside})`}>
          <g className={styles.origin} fill={`url(#${glow})`}>
            {lights.map((layer, depth) => (
              <g className={styles.layer} key={depth} style={{animationDelay: `${75 + depth * 85}ms`}}>
                {[layer.filter(({ x }) => x >= NEAR), layer.filter(({ x }) => x < NEAR)].map((some, away) => (
                  <g key={away} className={away ? styles.away : undefined}>
                    {some.map(({ x, y, radius, opacity, delay }, i) => (
                      <circle key={i} cx={x} cy={y} r={radius} fillOpacity={opacity}
                        style={{animationDelay: `${delay}s`}} />
                    ))}
                  </g>
                ))}
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}

export type Beat = { id: string; side?: "left" | "right"; content: ReactNode };

// Each visit to the homepage carries a name in the browser's history, and where it
// was left is kept under that name, so Back returns to that scene. The browser's
// own memory can be applied too early, to the shorter page before it.
const PLACE = "gt-home-place:";
// Loading the homepage itself is always a new visit, even at an address the
// browser remembers a name for: the opening plays every time.
let loaded = false;
function isNewLoad() {
  const page = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  const fresh = !loaded && !!page && page.type !== "back_forward" && new URL(page.name).pathname === window.location.pathname;
  loaded = true;
  return fresh;
}

// The homepage story. It opens on the floating bulb and the question; scrolling
// takes you through the glass into the world inside it, and the beats arrive
// one at a time in the places they belong to.
// The opening plays every time the page loads at the top. A page opened
// part-way down (a link to a beat, or a reload there) goes straight to it.
export function CreatorsHero({ beats }: { beats: Beat[] }) {
  const hero = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLCanvasElement>(null);
  const stream = useRef<HTMLCanvasElement>(null);
  const lights = useRef<ReturnType<typeof startColumn> | null>(null);
  const pausedNow = useRef(false);
  const painting = useRef(true); // the picture in the glass is on show
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = useRef<SVGSVGElement>(null);
  const level = useRef<SVGPathElement>(null);
  const player = useRef<ReturnType<typeof startStudio> | null>(null);
  const [phase, setPhase] = useState<"opening" | "question" | "skipped">("opening");
  const intro = phase === "opening";
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);

  const skip = useCallback(() => {
    player.current?.skip();
    setPhase("skipped");
  }, []);

  // A down-arrow button pressed before the world has taken over, or where it cannot
  // be drawn: go straight there. A plain #link would leave an entry in the history
  // that Back cannot return from.
  const glide = (e: MouseEvent) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>("a[data-go]"), to = link?.dataset.go;
    if (!to || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    document.getElementById(to)?.scrollIntoView({ behavior: "instant" });
    area.current?.children[beats.findIndex(({ id }) => id === to)]?.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
  };

  useLayoutEffect(() => {
    let visit: string | undefined = isNewLoad() ? undefined : window.history.state?.homeVisit;
    const keep = () => {
      try { window.sessionStorage.setItem(PLACE + visit, String(Math.round(window.scrollY))); } catch { /* then the browser's own memory has to do */ }
    };
    if (visit) {
      let left = 0;
      try { left = Number(window.sessionStorage.getItem(PLACE + visit)); } catch { /* as above */ }
      if (left) window.scrollTo({ top: left, behavior: "instant" });
    } else {
      visit = `${Date.now()}-${Math.random()}`;
      window.history.replaceState({ ...window.history.state, homeVisit: visit }, "");
    }
    window.addEventListener("pagehide", keep);
    return () => { window.removeEventListener("pagehide", keep); keep(); };
  }, []);

  useLayoutEffect(() => {
    if (phase === "question" && !paused && canvas.current && ink.current) {
      return writeQuestion(canvas.current, ink.current);
    }
  }, [phase, paused]);

  useEffect(() => {
    const target = canvas.current, water = level.current;
    if (!target || !water || typeof window.requestAnimationFrame !== "function") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") skip(); };
    const skipOnScroll = () => { if (window.scrollY > 24) skip(); };
    const safety = window.setTimeout(skip, 6500 / INTRO_PACE);
    function show() {
      window.clearTimeout(safety);
      setReady(true);
    }
    function fallback() {
      setFailed(true);
      skip();
    }
    const controller = startStudio(target, water, show, fallback, () => {
      setPhase(current => current === "opening" ? "question" : current);
    });
    player.current = controller;
    skipOnScroll();
    window.addEventListener("keydown", escape);
    window.addEventListener("scroll", skipOnScroll, {passive: true});
    motion.addEventListener("change", skip);
    return () => {
      controller.dispose();
      window.clearTimeout(safety);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", skipOnScroll);
      motion.removeEventListener("change", skip);
    };
  }, [skip]);

  useEffect(() => { pausedNow.current = paused; lights.current?.wake(); }, [paused]);
  useEffect(() => {
    const section = hero.current, rail = track.current, text = area.current, view = world.current, bulb = canvas.current, dim = shade.current;
    const float = section?.querySelector<HTMLElement>("[data-float]"), glass = section?.querySelector<HTMLElement>("[data-glass]");
    if (!section || !rail || !text || !view || !bulb || !dim || !float || !glass || typeof ResizeObserver !== "function") return;
    const panels = Array.from(text.querySelectorAll<HTMLElement>("[data-beat]"));
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const column = stream.current
      // The first beat's box is the text block (the area spans the whole stage).
      ? startColumn(stream.current, () => !pausedNow.current && !still.matches && section.dataset.portal === undefined, panels[0], () => section.hasAttribute("data-creators-intro"))
      : undefined;
    lights.current = column ?? null;
    let hover = hoverAt(0, 0, 0), portal: ReturnType<typeof startPortal> | undefined, left = false;
    const stopHover = startHover(section, float, section.querySelector<HTMLElement>("[data-pool]"), h => { hover = h; });
    void import("../portal/portal").then(({ startPortal }) => {
      if (left) return;
      portal = startPortal({
        hero: section, track: rail, canvas: view, painting: bulb, glass, float, shade: dim, beats: panels,
        motes: () => column?.time() ?? 0, released: () => column?.wake(), hover: () => hover, paused: () => pausedNow.current,
        walkers: (at, blend, halted, turn) => player.current!.walkers(at, blend, halted, turn),
        // Nobody sees the painting once you are inside, so it can rest.
        atWork: drawing => {
          if (drawing === painting.current) return;
          painting.current = drawing;
          player.current?.pause(!drawing || pausedNow.current);
        },
      });
    }, () => { section.dataset.flat = ""; });
    return () => { left = true; portal?.dispose(); stopHover(); column?.dispose(); lights.current = null; };
  }, []);

  function replay() {
    window.scrollTo({ top: 0, behavior: "instant" });
    setPhase("opening");
    setReady(false);
    setPaused(false);
    player.current?.replay();
  }

  return (
    <section
      ref={hero}
      className={styles.hero}
      data-testid="home-hero"
      data-creators-home=""
      data-creators-intro={intro || undefined}
      data-question={phase === "question" || undefined}
      data-ready={ready || undefined}
      data-paused={paused || undefined}
      data-failed={failed || undefined}
      onClick={glide}
    >
      <div className={styles.inner}>
        {/* It outlives both drawings of the bulb, so it is always there to be read. */}
        <span className="sr-only" role="img" aria-label="Inside a glowing light bulb, people sketch, build and try a new app together." />
        {/* The bulb as you walk up to it, and the world inside. */}
        <canvas ref={world} className={styles.world} aria-hidden="true" />
        <div className={styles.stage}>
          {/* Everything that hovers moves together, so no seam opens between them. */}
          <div className={styles.float} data-float="">
          <div className={styles.glass} data-glass="" aria-hidden="true">
            <Atmosphere />
            <canvas ref={canvas} width="1254" height="1254" aria-hidden="true" />
            <div className={styles.mark}><LoadingMark level={level} /></div>
            <noscript><div className={styles.poster} style={{backgroundImage:`url(${artwork})`}} /></noscript>
          </div>
          {/* The bulb's own lights, floating around it until the portal draws them. */}
          <canvas ref={stream} className={styles.column} aria-hidden="true" />
          </div>
          {/* The pool of light under the bulb stays on the ground as it hovers. */}
          <div className={styles.pool} data-pool="" aria-hidden="true" />
        </div>
        <div ref={shade} className={styles.shade} aria-hidden="true" />
        <div ref={area} className={styles.content}>
          {beats.map(({ id, side = "left", content }, i) => (
            <div key={id} className={styles.beat} data-beat={i} data-side={side} onFocus={i === 0 ? skip : undefined}>
              {content}
            </div>
          ))}
        </div>
        <svg ref={ink} aria-hidden="true" className={styles.ink} fill="none">
          <path stroke="#ff9417" strokeWidth="6" opacity=".78" />
          <path stroke="#ffe294" strokeWidth="1.85" />
          <g>
            <circle r="9" fill="#ffb628" opacity=".35" />
            <path d="M-25 0 -3 -1 0 -14 2 0 25 0 2 1 0 14 -2 1Z" fill="#fff5bc" />
            <circle r="3.3" fill="white" />
          </g>
        </svg>
        {intro ? (
          <button type="button" className={styles.skip} onClick={skip}>Skip intro</button>
        ) : ready && (
          <div className={styles.controls}>
            <button type="button" aria-label="Replay introduction" title="Replay introduction" onClick={replay}>
              <RotateCcw size={16} aria-hidden="true" />
            </button>
            <button type="button" aria-label={paused ? "Play animation" : "Pause animation"}
              title={paused ? "Play animation" : "Pause animation"}
              onClick={() => {
                if (!paused) skip();
                player.current?.pause(!paused || !painting.current);
                setPaused(!paused);
              }}>
              {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            </button>
          </div>
        )}
      </div>
      {/* Page links land on each beat at rest; the track is the scroll length. */}
      {beats.map(({ id }, i) => (
        <span key={id} id={id} className={styles.anchor} style={{ "--at": BEATS[i].at, "--n": i } as CSSProperties} />
      ))}
      <div ref={track} className={styles.track} style={{ "--story": END, "--stops": beats.length - 1 } as CSSProperties} aria-hidden="true" />
    </section>
  );
}
