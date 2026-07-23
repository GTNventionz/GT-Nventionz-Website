import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/lib/theme";
import { MobileNavigation } from "./mobile-navigation";

const routes = [
  ["Founders", "/for-founders"],
  ["Businesses", "/for-businesses"],
  ["How We Create", "/how-we-create"],
  ["About", "/about"],
] as const;

const navigationLinkClasses =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring";

export function SiteHeader({ initialTheme }: { initialTheme: Theme }) {
  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-40 border-b border-border/80 bg-background/92 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-20 max-w-[90rem] items-center gap-5 px-5 md:px-8">
        <Link
          href="/"
          aria-label="GT Nventionz home"
          className="mr-auto rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <Logo className="h-14 w-[4.6rem]" preloadTheme={initialTheme} />
        </Link>
        <nav
          aria-label="Primary navigation"
          data-testid="desktop-navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          {routes.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className={navigationLinkClasses}
            >
              {label}
            </Link>
          ))}
        </nav>
        <ThemeToggle initialTheme={initialTheme} />
        <Button asChild size="xl" pill className="hidden min-h-11 lg:inline-flex">
          <Link href="/apply">Apply</Link>
        </Button>
        <MobileNavigation />
      </div>
    </header>
  );
}
