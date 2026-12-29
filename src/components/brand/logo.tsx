import Image from "next/image";

interface LogoProps {
  className?: string;
}

// The header is a black band in both themes, so the gold logo always has black behind it.
export function Logo({ className = "" }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="GT Nventionz"
      className={`relative inline-block aspect-[92/68] ${className}`}
    >
      <Image
        src="/brand/gt-nventionz-logo-gold-on-dark.svg"
        alt=""
        aria-hidden="true"
        fill
        preload
        sizes="132px"
        className="object-contain"
      />
    </span>
  );
}
