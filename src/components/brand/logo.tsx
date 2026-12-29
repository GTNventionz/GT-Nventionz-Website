import Image from "next/image";
import type { Theme } from "@/lib/theme";

interface LogoProps {
  className?: string;
  preloadTheme?: Theme;
}

// The two logos cross-fade in step with the header's 0.4s colour change, so when the
// homepage header turns see-through the logo changes colour with it instead of jumping.
export function Logo({ className = "", preloadTheme }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="GT Nventionz"
      className={`relative inline-block aspect-[92/68] ${className}`}
    >
      <Image
        src="/brand/gt-nventionz-logo-gold-on-light.svg"
        alt=""
        aria-hidden="true"
        fill
        preload={preloadTheme === "light"}
        sizes="132px"
        className="object-contain [transition:opacity_0.4s] dark:opacity-0"
      />
      <Image
        src="/brand/gt-nventionz-logo-gold-on-dark.svg"
        alt=""
        aria-hidden="true"
        fill
        preload={preloadTheme === "dark"}
        loading="eager" // the homepage switches to it as you scroll, in either theme
        sizes="132px"
        className="object-contain opacity-0 [transition:opacity_0.4s] dark:opacity-100"
      />
    </span>
  );
}
