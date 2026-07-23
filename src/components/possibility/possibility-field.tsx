"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

type FieldPhase = "latent" | "awakened" | "formed" | "directed";
type FieldPoint = { x: number; y: number };
type NodeOffset = FieldPoint;

type FieldNode = {
  id: string;
  x: number;
  y: number;
  radius: number;
  revealAt: number;
  mobile: "visible" | "hidden";
  terminal?: boolean;
};

type FieldEdge = {
  id: string;
  source: FieldNode["id"];
  target: FieldNode["id"];
  revealAt: number;
  mobile: "visible" | "hidden";
  direction?: "founder" | "business";
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const FINE_POINTER_QUERY = "(hover:hover) and (pointer:fine)";
const INFLUENCE_RADIUS = 150;
const MAX_INFLUENCE = 10;
const POINTER_EASING = 0.28;
const POINTER_SETTLE_THRESHOLD = 0.02;

const PHASE_INDEX: Record<FieldPhase, number> = {
  latent: 0,
  awakened: 1,
  formed: 2,
  directed: 3,
};

const NEXT_PHASE: Record<Exclude<FieldPhase, "directed">, FieldPhase> = {
  latent: "awakened",
  awakened: "formed",
  formed: "directed",
};

const PHASE_DELAY: Record<Exclude<FieldPhase, "directed">, number> = {
  latent: 240,
  awakened: 420,
  formed: 520,
};

const FIELD_NODES: readonly FieldNode[] = [
  {
    id: "seed",
    x: 104,
    y: 250,
    radius: 8,
    revealAt: 0,
    mobile: "visible",
  },
  {
    id: "insight",
    x: 198,
    y: 250,
    radius: 6,
    revealAt: 1,
    mobile: "visible",
  },
  {
    id: "core",
    x: 316,
    y: 250,
    radius: 9,
    revealAt: 2,
    mobile: "visible",
  },
  {
    id: "scaffold-top",
    x: 286,
    y: 128,
    radius: 5,
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "scaffold-bottom",
    x: 286,
    y: 372,
    radius: 5,
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "bridge",
    x: 408,
    y: 250,
    radius: 5,
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "founder-gate",
    x: 464,
    y: 166,
    radius: 6,
    revealAt: 2,
    mobile: "visible",
  },
  {
    id: "business-gate",
    x: 464,
    y: 334,
    radius: 6,
    revealAt: 2,
    mobile: "visible",
  },
  {
    id: "founder",
    x: 594,
    y: 116,
    radius: 10,
    revealAt: 3,
    mobile: "visible",
    terminal: true,
  },
  {
    id: "business",
    x: 594,
    y: 384,
    radius: 10,
    revealAt: 3,
    mobile: "visible",
    terminal: true,
  },
] as const;

const FIELD_EDGES: readonly FieldEdge[] = [
  {
    id: "seed-insight",
    source: "seed",
    target: "insight",
    revealAt: 1,
    mobile: "visible",
  },
  {
    id: "insight-core",
    source: "insight",
    target: "core",
    revealAt: 2,
    mobile: "visible",
  },
  {
    id: "core-founder-gate",
    source: "core",
    target: "founder-gate",
    revealAt: 2,
    mobile: "visible",
  },
  {
    id: "core-business-gate",
    source: "core",
    target: "business-gate",
    revealAt: 2,
    mobile: "visible",
  },
  {
    id: "founder-direction",
    source: "founder-gate",
    target: "founder",
    revealAt: 3,
    mobile: "visible",
    direction: "founder",
  },
  {
    id: "business-direction",
    source: "business-gate",
    target: "business",
    revealAt: 3,
    mobile: "visible",
    direction: "business",
  },
  {
    id: "insight-scaffold-top",
    source: "insight",
    target: "scaffold-top",
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "insight-scaffold-bottom",
    source: "insight",
    target: "scaffold-bottom",
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "scaffold-top-founder-gate",
    source: "scaffold-top",
    target: "founder-gate",
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "scaffold-bottom-business-gate",
    source: "scaffold-bottom",
    target: "business-gate",
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "scaffold-top-bridge",
    source: "scaffold-top",
    target: "bridge",
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "scaffold-bottom-bridge",
    source: "scaffold-bottom",
    target: "bridge",
    revealAt: 2,
    mobile: "hidden",
  },
  {
    id: "bridge-core",
    source: "bridge",
    target: "core",
    revealAt: 2,
    mobile: "hidden",
  },
] as const;

const NODE_BY_ID = new Map(FIELD_NODES.map((node) => [node.id, node]));

function finitePoint(point: FieldPoint): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

export function calculateNodeOffset(
  node: FieldPoint,
  pointer: FieldPoint,
  radius = INFLUENCE_RADIUS,
  cap = MAX_INFLUENCE,
): NodeOffset {
  if (
    !finitePoint(node) ||
    !finitePoint(pointer) ||
    !Number.isFinite(radius) ||
    !Number.isFinite(cap) ||
    radius <= 0 ||
    cap <= 0
  ) {
    return { x: 0, y: 0 };
  }

  const dx = node.x - pointer.x;
  const dy = node.y - pointer.y;
  const distance = Math.hypot(dx, dy);

  if (!Number.isFinite(distance) || distance <= 0 || distance >= radius) {
    return { x: 0, y: 0 };
  }

  const magnitude = Math.min(
    cap,
    Math.max(0, Math.sin((Math.PI * distance) / radius) * cap),
  );
  const x = (dx / distance) * magnitude;
  const y = (dy / distance) * magnitude;

  return finitePoint({ x, y }) ? { x, y } : { x: 0, y: 0 };
}

export function clientPointToSvg(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): FieldPoint | null {
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;

  const bounds = svg.getBoundingClientRect();
  if (
    !Number.isFinite(bounds.width) ||
    !Number.isFinite(bounds.height) ||
    bounds.width <= 0 ||
    bounds.height <= 0
  ) {
    return null;
  }

  try {
    const matrix = svg.getScreenCTM();
    if (!matrix || typeof svg.createSVGPoint !== "function") return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const transformed = point.matrixTransform(matrix.inverse());
    const result = { x: transformed.x, y: transformed.y };
    return finitePoint(result) ? result : null;
  } catch {
    return null;
  }
}

function useLiveMediaQuery(query: string): boolean | null {
  const [matches, setMatches] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mediaQuery = window.matchMedia(query);
    const update = (event?: MediaQueryListEvent) => {
      setMatches(event?.matches ?? mediaQuery.matches);
    };

    update();
    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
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

function useFieldInView(ref: React.RefObject<SVGSVGElement | null>) {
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

function safeNodePosition(
  node: FieldNode,
  offsets: Readonly<Record<string, NodeOffset>>,
) {
  const offset = offsets[node.id] ?? { x: 0, y: 0 };
  const x = node.x + (Number.isFinite(offset.x) ? offset.x : 0);
  const y = node.y + (Number.isFinite(offset.y) ? offset.y : 0);
  return {
    x: Number.isFinite(x) ? x : node.x,
    y: Number.isFinite(y) ? y : node.y,
  };
}

export function PossibilityField() {
  const svgRef = useRef<SVGSVGElement>(null);
  const instanceId = useId().replaceAll(":", "");
  const glowId = `possibility-glow-${instanceId}`;
  const arrowId = `possibility-arrow-${instanceId}`;
  const reduced = useLiveMediaQuery(REDUCED_MOTION_QUERY);
  const finePointer = useLiveMediaQuery(FINE_POINTER_QUERY);
  const documentVisible = useDocumentVisible();
  const inView = useFieldInView(svgRef);
  const [phase, setPhase] = useState<FieldPhase>("directed");
  const [revealComplete, setRevealComplete] = useState(false);
  const [offsets, setOffsets] = useState<Readonly<Record<string, NodeOffset>>>(
    {},
  );
  const offsetsRef = useRef<Readonly<Record<string, NodeOffset>>>({});
  const phaseRef = useRef<FieldPhase>("directed");
  const revealStartedRef = useRef(false);
  const remainingDelayRef = useRef<number | null>(null);
  const latestPointerRef = useRef<FieldPoint | null>(null);
  const frameRef = useRef<number | null>(null);

  const active =
    reduced === false &&
    finePointer === true &&
    documentVisible === true &&
    inView === true;
  const phaseIndex = PHASE_INDEX[phase];

  const cancelFrame = useCallback(() => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    latestPointerRef.current = null;
  }, []);

  const resetPointer = useCallback(() => {
    cancelFrame();
    offsetsRef.current = {};
    setOffsets({});
  }, [cancelFrame]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (!active || revealStartedRef.current) return;
    revealStartedRef.current = true;
    remainingDelayRef.current = null;
    phaseRef.current = "latent";
    setPhase("latent");
  }, [active]);

  useEffect(() => {
    if (!active || !revealStartedRef.current || phase === "directed") return;

    const currentPhase: Exclude<FieldPhase, "directed"> = phase;
    const delay =
      remainingDelayRef.current ?? PHASE_DELAY[currentPhase];
    const deadline = Date.now() + delay;
    let fired = false;
    const timeout = window.setTimeout(() => {
      fired = true;
      remainingDelayRef.current = null;
      const next = NEXT_PHASE[currentPhase];
      phaseRef.current = next;
      if (next === "directed") setRevealComplete(true);
      setPhase(next);
    }, delay);

    return () => {
      window.clearTimeout(timeout);
      if (!fired && phaseRef.current === currentPhase) {
        remainingDelayRef.current = Math.max(0, deadline - Date.now());
      }
    };
  }, [active, phase]);

  useEffect(() => {
    if (!active) return;

    const svg = svgRef.current;
    if (!svg) return;

    const updatePointer = () => {
      frameRef.current = null;
      const latest = latestPointerRef.current;
      if (!latest) return;
      const point = clientPointToSvg(svg, latest.x, latest.y);
      if (!point) {
        offsetsRef.current = {};
        setOffsets({});
        return;
      }

      const targetOffsets: Record<string, NodeOffset> = {};
      for (const node of FIELD_NODES) {
        targetOffsets[node.id] = calculateNodeOffset(node, point);
      }

      const nextOffsets: Record<string, NodeOffset> = {};
      let settling = false;
      for (const node of FIELD_NODES) {
        const current = offsetsRef.current[node.id] ?? { x: 0, y: 0 };
        const target = targetOffsets[node.id];
        const next = {
          x: current.x + (target.x - current.x) * POINTER_EASING,
          y: current.y + (target.y - current.y) * POINTER_EASING,
        };
        const remaining = Math.hypot(
          target.x - next.x,
          target.y - next.y,
        );
        if (remaining > POINTER_SETTLE_THRESHOLD) {
          settling = true;
          nextOffsets[node.id] = next;
        } else {
          nextOffsets[node.id] = target;
        }
      }

      offsetsRef.current = nextOffsets;
      setOffsets(nextOffsets);
      if (settling) {
        frameRef.current = window.requestAnimationFrame(updatePointer);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      latestPointerRef.current = { x: event.clientX, y: event.clientY };
      if (frameRef.current === null) {
        frameRef.current = window.requestAnimationFrame(updatePointer);
      }
    };

    const handlePointerLeave = () => resetPointer();

    svg.addEventListener("pointermove", handlePointerMove, { passive: true });
    svg.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    return () => {
      svg.removeEventListener("pointermove", handlePointerMove);
      svg.removeEventListener("pointerleave", handlePointerLeave);
      resetPointer();
    };
  }, [active, resetPointer]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof window.ResizeObserver !== "function") return;
    const observer = new window.ResizeObserver(() => resetPointer());
    observer.observe(svg);
    return () => observer.disconnect();
  }, [resetPointer]);

  useEffect(() => cancelFrame, [cancelFrame]);

  const transition = active
    ? "opacity 360ms cubic-bezier(.16,1,.3,1), stroke-width 360ms cubic-bezier(.16,1,.3,1), fill 360ms cubic-bezier(.16,1,.3,1), r 360ms cubic-bezier(.16,1,.3,1)"
    : "none";
  const showEmphasis =
    revealComplete || (phase !== "directed" && active);

  return (
    <svg
      ref={svgRef}
      data-testid="possibility-field"
      data-motion={active ? "active" : "static"}
      data-phase={phase}
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 680 500"
      className="aspect-[8/7] w-full overflow-visible text-ion sm:aspect-[1.18]"
    >
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor="var(--ion)" stopOpacity=".26" />
          <stop offset=".72" stopColor="var(--ion)" stopOpacity=".08" />
          <stop offset="1" stopColor="var(--ion)" stopOpacity="0" />
        </radialGradient>
        <marker
          id={arrowId}
          markerHeight="9"
          markerWidth="9"
          markerUnits="userSpaceOnUse"
          orient="auto"
          refX="8"
          refY="4.5"
        >
          <path d="M0 0L9 4.5L0 9Z" fill="var(--foreground)" />
        </marker>
      </defs>

      <rect
        x="1"
        y="1"
        width="678"
        height="498"
        rx="42"
        className="fill-surface stroke-border"
      />
      <g data-layer="energy" pointerEvents="none">
        <circle
          cx="316"
          cy="250"
          r="188"
          fill={`url(#${glowId})`}
          opacity="0.54"
        />
        <circle
          data-emphasis-energy
          cx="316"
          cy="250"
          r="188"
          fill={`url(#${glowId})`}
          opacity={showEmphasis && phaseIndex >= 1 ? 0.46 : 0}
          style={{ transition }}
        />
      </g>

      <g data-layer="base">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {FIELD_EDGES.map((edge) => {
            const source = NODE_BY_ID.get(edge.source);
            const target = NODE_BY_ID.get(edge.target);
            if (!source || !target) return null;
            const sourcePoint = safeNodePosition(source, offsets);
            const targetPoint = safeNodePosition(target, offsets);
            const direction = Boolean(edge.direction);

            return (
              <path
                key={edge.id}
                data-edge={edge.id}
                data-complete="true"
                data-source={edge.source}
                data-target={edge.target}
                data-mobile={edge.mobile}
                data-direction={edge.direction}
                d={`M${sourcePoint.x} ${sourcePoint.y}L${targetPoint.x} ${targetPoint.y}`}
                stroke={direction ? "var(--foreground)" : "var(--muted)"}
                strokeWidth={direction ? 2.5 : 1.75}
                opacity={direction ? 1 : 0.8}
                markerEnd={direction ? `url(#${arrowId})` : undefined}
                className={
                  edge.mobile === "hidden" ? "hidden sm:block" : undefined
                }
              />
            );
          })}
        </g>

        <g>
          {FIELD_NODES.map((node) => {
            const position = safeNodePosition(node, offsets);
            return (
              <circle
                key={node.id}
                data-node={node.id}
                data-node-id={node.id}
                data-complete="true"
                data-mobile={node.mobile}
                data-offset-x={position.x - node.x}
                data-offset-y={position.y - node.y}
                cx={position.x}
                cy={position.y}
                r={node.radius}
                fill="var(--background)"
                stroke={node.terminal ? "var(--foreground)" : "var(--muted)"}
                strokeWidth={node.terminal ? 3 : 2}
                className={
                  node.mobile === "hidden" ? "hidden sm:block" : undefined
                }
              />
            );
          })}
        </g>
      </g>

      <g
        data-layer="emphasis"
        data-emphasis-phase={showEmphasis ? phase : "none"}
        pointerEvents="none"
      >
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {FIELD_EDGES.map((edge) => {
            const source = NODE_BY_ID.get(edge.source);
            const target = NODE_BY_ID.get(edge.target);
            if (!source || !target) return null;
            const sourcePoint = safeNodePosition(source, offsets);
            const targetPoint = safeNodePosition(target, offsets);
            const visible = showEmphasis && phaseIndex >= edge.revealAt;
            const direction = Boolean(edge.direction);

            return (
              <path
                key={edge.id}
                data-emphasis-edge={edge.id}
                data-emphasis-direction={edge.direction}
                data-mobile={edge.mobile}
                d={`M${sourcePoint.x} ${sourcePoint.y}L${targetPoint.x} ${targetPoint.y}`}
                stroke={direction ? "var(--foreground)" : "var(--primary)"}
                strokeWidth={direction ? 3.25 : 3}
                opacity={visible ? 1 : 0}
                className={
                  edge.mobile === "hidden" ? "hidden sm:block" : undefined
                }
                style={{ transition }}
              />
            );
          })}
        </g>

        <g>
          {FIELD_NODES.map((node) => {
            const position = safeNodePosition(node, offsets);
            const visible = showEmphasis && phaseIndex >= node.revealAt;
            return (
              <circle
                key={node.id}
                data-emphasis-node={node.id}
                data-mobile={node.mobile}
                cx={position.x}
                cy={position.y}
                r={node.radius + (visible && !node.terminal ? 1.5 : 0)}
                fill="var(--primary)"
                stroke={
                  node.terminal ? "var(--foreground)" : "var(--primary)"
                }
                strokeWidth={node.terminal ? 3 : 2.5}
                opacity={visible ? 1 : 0}
                className={
                  node.mobile === "hidden" ? "hidden sm:block" : undefined
                }
                style={{ transition }}
              />
            );
          })}
        </g>
      </g>
    </svg>
  );
}
