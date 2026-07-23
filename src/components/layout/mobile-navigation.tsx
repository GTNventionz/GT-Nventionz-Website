"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { AudiencePathLink } from "@/components/audience/audience-path-link";
import { useAudiencePreference } from "@/components/audience/audience-preference-provider";
import { Button } from "@/components/ui/button";
import { primaryRoutes } from "@/content/site";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const navigationLinkClasses =
  "min-h-11 border-b border-border py-3 text-xl font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

export function MobileNavigation() {
  const { applyHref } = useAudiencePreference();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Open navigation"
          data-testid="mobile-navigation-trigger"
          className="min-h-11 min-w-11 lg:hidden"
        >
          <Menu aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent placement="right" data-testid="mobile-navigation">
        <SheetHeader>
          <SheetTitle>Navigate GT Nventionz</SheetTitle>
          <SheetDescription>Choose a page or begin an application.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <nav aria-label="Mobile navigation" className="grid gap-2 pt-6">
            {primaryRoutes
              .filter((route) => route.href !== "/apply")
              .map((route) => (
                <SheetClose asChild key={route.href}>
                  {route.audience ? (
                    <AudiencePathLink
                      audience={route.audience}
                      href={route.href}
                      className={navigationLinkClasses}
                    >
                      {route.label}
                    </AudiencePathLink>
                  ) : (
                    <Link
                      href={route.href}
                      className={navigationLinkClasses}
                    >
                      {route.label}
                    </Link>
                  )}
                </SheetClose>
              ))}
            <SheetClose asChild>
              <Button asChild size="xl" pill className="mt-4 min-h-11">
                <Link href={applyHref}>Apply to build with us</Link>
              </Button>
            </SheetClose>
          </nav>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
