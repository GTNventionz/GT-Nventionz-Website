import type { PropsWithChildren } from "react";
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
import { AmbientGrid } from "@/components/motion/ambient-grid";
import { SkipNavContent, SkipNavLink } from "@/components/ui/skip-nav";
import type { Theme } from "@/lib/theme";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface SiteShellProps extends PropsWithChildren {
  initialTheme: Theme;
}

export function SiteShell({ children, initialTheme }: SiteShellProps) {
  return (
    <AudiencePreferenceProvider>
      <AmbientGrid />
      <SkipNavLink id="main-content">Skip to content</SkipNavLink>
      <div className="relative z-10">
        <SiteHeader initialTheme={initialTheme} />
        <SkipNavContent asChild id="main-content">
          <main data-testid="site-main">{children}</main>
        </SkipNavContent>
        <SiteFooter />
      </div>
    </AudiencePreferenceProvider>
  );
}
