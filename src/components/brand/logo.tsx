import Image from "next/image";
import type { Theme } from "@/lib/theme";

interface LogoProps {
  className?: string;
  preloadTheme?: Theme;
}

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
        className="object-contain dark:hidden"
      />
      <Image
        src="/brand/gt-nventionz-logo-gold-on-dark.svg"
        alt=""
        aria-hidden="true"
        fill
        preload={preloadTheme === "dark"}
        loading="eager" // the homepage switches to it as you scroll, in either theme
        sizes="132px"
        className="hidden object-contain dark:block"
      />
    </span>
  );
}
