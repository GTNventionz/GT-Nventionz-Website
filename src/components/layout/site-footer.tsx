import Link from "next/link";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { AudiencePathLink } from "@/components/audience/audience-path-link";
import { primaryRoutes, supportingRoutes } from "@/content/site";

const linkStyle =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm text-sm outline-none transition-colors hover:text-ion focus-visible:ring-[3px] focus-visible:ring-ring";

export function SiteFooter() {
  return (
    <footer data-testid="site-footer" className="bg-[#0a0a0a] text-white [--ring:#159bff]">
      <div className="mx-auto w-full px-5 py-16 md:px-8 lg:min-h-[341px] lg:w-5/6 lg:max-w-[75rem] lg:px-0 lg:py-[80px]">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="font-display text-[2rem] font-bold leading-tight">
              GT NVENTIONZ
            </p>
            <p className="mt-3 max-w-[27rem] text-base leading-6 text-[#b8b8b8]">
              Awakening people to what is possible and empowering them to create it.
            </p>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-start gap-x-6 text-white lg:gap-x-9"
          >
            {primaryRoutes.map((route) =>
              route.href === "/apply" ? (
                <AudienceApplyLink
                  key={route.href}
                  variant="link"
                  className={`${linkStyle} h-auto px-0 text-white font-normal no-underline`}
                >
                  {route.label}
                </AudienceApplyLink>
              ) : route.audience ? (
                <AudiencePathLink
                  key={route.href}
                  href={route.href}
                  audience={route.audience}
                  className={linkStyle}
                >
                  {route.label}
                </AudiencePathLink>
              ) : (
                <Link key={route.href} href={route.href} className={linkStyle}>
                  {route.label}
                </Link>
              ),
            )}
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-[#333] pt-5 text-[#b8b8b8] md:flex-row md:items-center md:justify-between">
          <p className="text-[0.8125rem]">© 2026 GT Nventionz Limited</p>
          <nav
            aria-label="Supporting navigation"
            className="flex flex-wrap gap-x-5 text-[#b8b8b8]"
          >
            {supportingRoutes.map((route) => (
              <Link key={route.href} href={route.href} className={linkStyle}>
                {route.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
