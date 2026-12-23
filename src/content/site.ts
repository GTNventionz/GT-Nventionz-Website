import type { AudiencePath } from "@/lib/audience";
import { canPublishPossibilities } from "./possibilities";

export type SiteHref =
  | "/for-founders"
  | "/for-businesses"
  | "/how-we-create"
  | "/about"
  | "/possibilities"
  | "/apply"
  | "/privacy"
  | "/terms"
  | "/accessibility";

interface SiteRouteContent {
  label: string;
  description: string;
}

type AudienceSiteRoute =
  | (SiteRouteContent & {
      href: "/for-founders";
      audience: Extract<AudiencePath, "founder">;
    })
  | (SiteRouteContent & {
      href: "/for-businesses";
      audience: Extract<AudiencePath, "business">;
    });

type GeneralSiteRoute = SiteRouteContent & {
  href: Exclude<SiteHref, AudienceSiteRoute["href"]>;
  audience?: never;
};

export type SiteRoute = AudienceSiteRoute | GeneralSiteRoute;

// Where applications go. Shown on the Apply page, so it is public.
export const applicationsEmail = "gtnvention@gmail.com";

const possibilityRoute: SiteRoute = {
  href: "/possibilities",
  label: "Possibilities",
  description:
    "Explore honestly labelled concepts, prototypes, and verified work.",
};

export const primaryRoutes: readonly SiteRoute[] = [
  {
    href: "/for-founders",
    label: "Founders",
    description: "Move from a promising idea to a useful product.",
    audience: "founder",
  },
  {
    href: "/for-businesses",
    label: "Businesses",
    description:
      "Build a stronger digital reality for an established business.",
    audience: "business",
  },
  {
    href: "/how-we-create",
    label: "How We Create",
    description: "Understand the five-stage end-to-end partnership.",
  },
  {
    href: "/about",
    label: "About",
    description: "Meet the purpose and founder behind GT Nventionz.",
  },
  ...(canPublishPossibilities() ? [possibilityRoute] : []),
  {
    href: "/apply",
    label: "Apply",
    description: "Apply to build with GT Nventionz.",
  },
];

export const supportingRoutes: readonly SiteRoute[] = [
  {
    href: "/privacy",
    label: "Privacy",
    description: "Privacy notice and review status.",
  },
  {
    href: "/terms",
    label: "Terms",
    description: "Website terms and review status.",
  },
  {
    href: "/accessibility",
    label: "Accessibility",
    description: "Accessibility statement and review status.",
  },
];
