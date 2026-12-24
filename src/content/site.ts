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

// The plain answer to "what do you do?", said the same way everywhere.
export const whatWeDo =
  "We design and build websites, online shops and apps, for new ideas and growing businesses.";

// Where applications go. Shown on the Apply page, so it is public.
export const applicationsEmail = "gtnventionz@gmail.com";

const possibilityRoute: SiteRoute = {
  href: "/possibilities",
  label: "Possibilities",
  description:
    "Explore honestly labelled concepts, prototypes, and verified work.",
};

export const primaryRoutes: readonly SiteRoute[] = [
  {
    href: "/for-founders",
    label: "For ideas",
    description: "Move from a promising idea to a useful product.",
    audience: "founder",
  },
  {
    href: "/for-businesses",
    label: "For businesses",
    description:
      "Build a stronger digital reality for an established business.",
    audience: "business",
  },
  {
    href: "/how-we-create",
    label: "How it works",
    description: "The five steps, from your first message to launch.",
  },
  {
    href: "/about",
    label: "About",
    description: "Meet the purpose and founder behind GT Nventionz.",
  },
  ...(canPublishPossibilities() ? [possibilityRoute] : []),
  {
    href: "/apply",
    label: "Start a project",
    description: "Answer three short questions by email.",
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
