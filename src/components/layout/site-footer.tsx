import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const supporting = [
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["Accessibility", "/accessibility"],
] as const;

export function SiteFooter() {
  return (
    <footer data-testid="site-footer" className="border-t border-border">
      <div className="mx-auto grid max-w-[90rem] gap-10 px-5 py-12 md:grid-cols-[1fr_auto] md:px-8">
        <div>
          <Logo className="h-16 w-[5.25rem]" />
          <p className="mt-4 max-w-md text-sm text-muted-foreground">
            Awakening people to what is possible and empowering them to create it.
          </p>
        </div>
        <nav
          aria-label="Supporting navigation"
          className="flex flex-wrap gap-6 text-sm"
        >
          {supporting.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
