"use client";

import { ArrowUpRight } from "lucide-react";
import { audiences } from "@/content/audiences";
import { AUDIENCE_PATHS } from "@/lib/audience";
import { AudiencePathLink } from "./audience-path-link";

export function AudienceGateway() {
  return (
    <div
      data-testid="audience-gateway"
      className="grid overflow-hidden rounded-[2rem] border border-border bg-surface md:grid-cols-2"
    >
      {AUDIENCE_PATHS.map((path) => {
        const audience = audiences[path];

        return (
          <AudiencePathLink
            key={path}
            audience={path}
            href={audience.href}
            className="group min-h-64 min-w-0 border-border p-7 outline-none transition-colors hover:bg-surface-alt focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring max-[359px]:p-4 max-[359px]:[&_svg]:hidden md:p-10 md:[&:first-child]:border-r"
          >
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              {audience.eyebrow}
            </span>
            <h3 className="mt-5 max-w-lg break-words text-3xl font-medium max-[359px]:text-2xl">
              {audience.headline}
            </h3>
            <span className="mt-10 inline-flex min-h-11 items-center gap-2 font-medium max-[359px]:block">
              {audience.label}
              <ArrowUpRight
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </span>
          </AudiencePathLink>
        );
      })}
    </div>
  );
}
