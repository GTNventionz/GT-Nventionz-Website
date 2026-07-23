import {
  Children,
  cloneElement,
  isValidElement,
  type AnchorHTMLAttributes,
  type HTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

const SKIP_NAV_ID = "skip-nav-content";

interface SkipNavChildAttributes extends HTMLAttributes<HTMLElement> {
  "data-slot"?: string;
}

export interface SkipNavLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /**
   * The id of the element to skip to.
   *
   * @default "skip-nav-content"
   */
  id?: string;
}

export const SkipNavLink = (props: SkipNavLinkProps) => {
  const { id = SKIP_NAV_ID, className, children, ...rest } = props;

  return (
    <a
      className={cn(
        "focus:fixed focus:inset-s-4 focus:top-4 focus:z-9999",
        "focus:min-h-11 focus:px-4 focus:py-3",
        "focus:bg-primary",
        "focus:text-primary-foreground focus:text-sm",
        "sr-only focus:not-sr-only",
        "focus:rounded-lg",
        "focus:outline-none focus:ring-[3px] focus:ring-ring",
        className
      )}
      data-slot="skip-nav-link"
      href={`#${id}`}
      {...rest}
    >
      {children ?? "Skip to content"}
    </a>
  );
};

export interface SkipNavContentProps
  extends HTMLAttributes<HTMLElement> {
  /**
   * The id that SkipNavLink links to.
   *
   * @default "skip-nav-content"
   */
  id?: string;
  asChild?: boolean;
}

export const SkipNavContent = (props: SkipNavContentProps) => {
  const {
    id = SKIP_NAV_ID,
    asChild = false,
    className,
    children,
    ...rest
  } = props;

  if (asChild) {
    const child = Children.only(children);

    if (!isValidElement<SkipNavChildAttributes>(child)) {
      return null;
    }

    return cloneElement(child, {
      ...rest,
      className: cn("outline-none", child.props.className, className),
      "data-slot": "skip-nav-content",
      id,
      tabIndex: -1,
    });
  }

  return (
    <div
      className={cn("outline-none", className)}
      data-slot="skip-nav-content"
      id={id}
      tabIndex={-1}
      {...rest}
    >
      {children}
    </div>
  );
};
