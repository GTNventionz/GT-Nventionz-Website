import Link from "next/link";
import { Menu } from "lucide-react";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { AudiencePathLink } from "@/components/audience/audience-path-link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { primaryRoutes } from "@/content/site";
import type { Theme } from "@/lib/theme";
import { MobileNavigation } from "./mobile-navigation";

const navigationLinkClasses =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring";

function NoScriptMobileNavigation() {
  return (
    <noscript>
      <style>{`
        [data-testid="mobile-navigation-trigger"] {
          display: none !important;
        }
      `}</style>
      <details
        data-testid="noscript-mobile-navigation"
        className="group relative lg:hidden"
      >
        <summary
          aria-label="Open navigation"
          className="inline-flex min-h-11 min-w-11 list-none items-center justify-center rounded-sm outline-none [&::-webkit-details-marker]:hidden"
        >
          <Menu aria-hidden="true" />
        </summary>
        <nav
          aria-label="Mobile navigation fallback"
          className="absolute right-0 top-[calc(100%+.75rem)] z-50 grid w-[min(20rem,calc(100vw-2rem))] gap-1 border border-border bg-background p-4 shadow-lg"
        >
          {primaryRoutes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className="inline-flex min-h-11 items-center border-b border-border px-2 py-3 text-lg font-medium"
            >
              {route.label}
            </Link>
          ))}
        </nav>
      </details>
    </noscript>
  );
}

export function SiteHeader({ initialTheme }: { initialTheme: Theme }) {
  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-40 bg-[var(--header-background)]"
    >
      <div
        data-testid="site-header-inner"
        className="relative mx-auto flex h-[66px] max-w-[90rem] items-center gap-1 px-2 min-[360px]:gap-[20px] min-[360px]:px-[20px] md:px-8 lg:h-[88px] lg:gap-8 lg:px-[8.3333%]"
      >
        <Link
          href="/"
          aria-label="GT Nventionz home"
          className="mr-auto shrink-0 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <Logo
            className="h-[48px] w-[56px] min-[360px]:h-[56px] min-[360px]:w-[74px] lg:h-[68px] lg:w-[92px]"
            preloadTheme={initialTheme}
          />
        </Link>
        <div className="flex items-center lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:gap-3 xl:gap-6">
        <nav
          aria-label="Primary navigation"
          data-testid="desktop-navigation"
          className="hidden items-center gap-6 lg:flex xl:gap-10"
        >
          {primaryRoutes
            .filter((route) => route.href !== "/apply")
            .map((route) =>
              route.audience ? (
                <AudiencePathLink
                  key={route.href}
                  audience={route.audience}
                  href={route.href}
                  className={navigationLinkClasses}
                >
                  {route.label}
                </AudiencePathLink>
              ) : (
                <Link
                  key={route.href}
                  href={route.href}
                  className={navigationLinkClasses}
                >
                  {route.label}
                </Link>
              ),
            )}
        </nav>
        <ThemeToggle initialTheme={initialTheme} />
        </div>
        <AudienceApplyLink
          size="xl"
          pill
          className="hidden min-h-[51px] px-6 bg-ion text-ion-foreground hover:bg-ion-hover lg:inline-flex"
        >
          Start a project
        </AudienceApplyLink>
        <MobileNavigation />
        <NoScriptMobileNavigation />
      </div>
    </header>
  );
}
