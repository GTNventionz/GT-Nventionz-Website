"use client";

import Link, { type LinkProps } from "next/link";
import type {
  AnchorHTMLAttributes,
  PropsWithChildren,
} from "react";
import type { AudiencePath } from "@/lib/audience";
import { useAudiencePreference } from "./audience-preference-provider";

type AudiencePathLinkProps = PropsWithChildren<
  LinkProps &
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
      audience: AudiencePath;
    }
>;

export function AudiencePathLink({
  audience,
  children,
  onClick,
  ...props
}: AudiencePathLinkProps) {
  const { chooseAudience } = useAudiencePreference();

  return (
    <Link
      {...props}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          chooseAudience(audience);
        }
      }}
    >
      {children}
    </Link>
  );
}
