"use client";

import Link from "next/link";
import type {
  ComponentProps,
  MouseEventHandler,
  ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import {
  applicationHref,
  type AudiencePath,
} from "@/lib/audience";
import { useAudiencePreference } from "./audience-preference-provider";

type AudienceApplyLinkProps = Omit<
  ComponentProps<typeof Button>,
  "asChild" | "onClick"
> & {
  children: ReactNode;
  audience?: AudiencePath;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function AudienceApplyLink({
  audience,
  children,
  onClick,
  ...buttonProps
}: AudienceApplyLinkProps) {
  const { applyHref, chooseAudience } = useAudiencePreference();
  const href = audience ? applicationHref(audience) : applyHref;

  return (
    <Button asChild {...buttonProps}>
      <Link
        href={href}
        prefetch={false}
        onClick={(event) => {
          onClick?.(event);

          if (audience && !event.defaultPrevented) {
            chooseAudience(audience);
          }
        }}
      >
        {children}
      </Link>
    </Button>
  );
}
