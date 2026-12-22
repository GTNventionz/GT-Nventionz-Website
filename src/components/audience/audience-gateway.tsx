"use client";

import { ArrowRight } from "lucide-react";
import { audiences } from "@/content/audiences";
import { AUDIENCE_PATHS } from "@/lib/audience";
import { AudiencePathLink } from "./audience-path-link";

export function AudienceGateway() {
  return (
    <div
      data-testid="audience-gateway"
      className="grid gap-6 md:grid-cols-2"
    >
      {AUDIENCE_PATHS.map((path) => {
        const audience = audiences[path];
        const isFounder = path === "founder";

        return (
          <AudiencePathLink
            key={path}
            audience={path}
            href={audience.href}
            className={`group flex min-h-64 min-w-0 flex-col items-start rounded-[2rem] border p-7 outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring max-[359px]:p-4 max-[359px]:[&_svg]:hidden md:min-h-[296px] md:p-12 ${isFounder ? "border-[#0a0a0a] bg-[#0a0a0a] text-white [--ring:#159bff] hover:bg-[#202020]" : "border-[#dededc] bg-white text-[#0a0a0a] [--ring:#0866b6] hover:bg-[#fafafa]"}`}
          >
            <span className={`text-xs font-semibold uppercase tracking-[0.14em] ${isFounder ? "text-ion" : "text-[#6827a2]"}`}>
              {audience.eyebrow}
            </span>
            <h3 className="mt-6 max-w-lg break-words text-3xl font-bold leading-[1.15] max-[359px]:text-2xl md:text-[2.25rem]">
              {audience.headline}
            </h3>
            <span className={`mt-6 inline-flex min-h-11 items-center gap-1 rounded-full px-6 py-3 text-sm font-semibold max-[359px]:px-4 ${isFounder ? "bg-ion text-[#0a0a0a]" : "bg-[#0a0a0a] text-white"}`}>
              {audience.label}
              <ArrowRight
                aria-hidden="true"
                size={15}
                className="shrink-0 transition-transform group-hover:translate-x-1"
              />
            </span>
          </AudiencePathLink>
        );
      })}
    </div>
  );
}
