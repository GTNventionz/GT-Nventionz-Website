export const AUDIENCE_PATHS = ["founder", "business"] as const;

export type AudiencePath = (typeof AUDIENCE_PATHS)[number];

export const AUDIENCE_SESSION_KEY = "gt-audience-path";

export function isAudiencePath(value: unknown): value is AudiencePath {
  return (
    typeof value === "string" &&
    AUDIENCE_PATHS.includes(value as AudiencePath)
  );
}

export function applicationHref(
  audience: AudiencePath | null,
): "/apply" | `/apply?audience=${AudiencePath}` {
  return audience ? `/apply?audience=${audience}` : "/apply";
}
