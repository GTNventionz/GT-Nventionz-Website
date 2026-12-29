import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { AUDIENCE_SESSION_KEY } from "@/lib/audience";
import { SiteShell } from "./site-shell";

describe("SiteShell", () => {
  it.each(["light", "dark"] as const)(
    "gives the header a black band with the gold logo in the %s theme",
    (initialTheme) => {
      render(
        <SiteShell initialTheme={initialTheme}>
          <h1>Page title</h1>
        </SiteShell>,
      );

      const header = screen.getByTestId("site-header");
      expect(header).toHaveClass("dark");
      expect(
        header.querySelector('img[src*="gt-nventionz-logo-gold-on-dark.svg"]'),
      ).not.toBeNull();
      expect(
        header.querySelector('img[src*="gt-nventionz-logo-light.svg"]'),
      ).toBeNull();
    },
  );

  it("exposes direct, accessible navigation around main content", () => {
    render(
      <SiteShell initialTheme="light">
        <h1>Page title</h1>
      </SiteShell>,
    );

    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByTestId("site-header")).toBeInTheDocument();
    const header = screen.getByTestId("site-header");
    const footer = screen.getByTestId("site-footer");
    expect(screen.getByTestId("site-header-inner")).toHaveClass(
      "gap-1",
      "px-2",
      "min-[360px]:gap-[20px]",
      "min-[360px]:px-[20px]",
    );
    expect(
      screen.getByRole("link", { name: "GT Nventionz home" }).firstElementChild,
    ).toHaveClass(
      "h-[48px]",
      "w-[56px]",
      "min-[360px]:h-[56px]",
      "min-[360px]:w-[74px]",
    );
    expect(screen.getByTestId("desktop-navigation")).toHaveAccessibleName(
      "Primary navigation",
    );
    expect(screen.getByTestId("mobile-navigation-trigger")).toHaveAccessibleName(
      "Open navigation",
    );
    expect(within(header).getByRole("link", { name: "About" })).toHaveClass(
      "min-h-11",
      "min-w-11",
      "focus-visible:ring-[3px]",
      "focus-visible:ring-ring",
    );
    expect(screen.getByRole("link", { name: "Terms" })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
    expect(screen.queryByRole("link", { name: "Possibilities" })).not.toBeInTheDocument();
    expect(
      within(header).getByRole("link", { name: "For ideas" }),
    ).toHaveAttribute("href", "/for-founders");
    expect(
      within(header).getByRole("link", { name: "For businesses" }),
    ).toHaveAttribute("href", "/for-businesses");
    expect(
      within(header).getByRole("link", { name: "How it works" }),
    ).toHaveAttribute("href", "/how-we-create");
    expect(screen.getByTestId("site-main")).toContainElement(
      screen.getByRole("heading", { name: "Page title" }),
    );
    expect(within(footer).getByRole("navigation", { name: "Footer navigation" })).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "For ideas" })).toHaveAttribute("href", "/for-founders");
    expect(within(footer).getByRole("link", { name: "For businesses" })).toHaveAttribute("href", "/for-businesses");
    expect(within(footer).getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
  });

  it("shares explicit Founder and Business choices with desktop and mobile Apply links", async () => {
    const user = userEvent.setup();
    render(
      <SiteShell initialTheme="light">
        <h1>Page title</h1>
      </SiteShell>,
    );

    const desktopNavigation = screen.getByTestId("desktop-navigation");
    const header = screen.getByTestId("site-header");
    const footer = screen.getByTestId("site-footer");
    const founderLink = within(desktopNavigation).getByRole("link", {
      name: "For ideas",
    });
    founderLink.focus();
    expect(founderLink).toHaveFocus();
    founderLink.setAttribute("target", "_blank");
    fireEvent.click(founderLink);

    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("founder");
    expect(within(header).getByRole("link", { name: "Start a project" })).toHaveAttribute(
      "href",
      "/apply?audience=founder",
    );
    expect(within(footer).getByRole("link", { name: "Start a project" })).toHaveAttribute(
      "href",
      "/apply?audience=founder",
    );

    await user.click(screen.getByTestId("mobile-navigation-trigger"));
    const mobileNavigation = screen.getByRole("dialog");
    expect(
      within(mobileNavigation).getByRole("link", {
        name: "Start a project",
      }),
    ).toHaveAttribute("href", "/apply?audience=founder");

    const businessLink = within(mobileNavigation).getByRole("link", {
      name: "For businesses",
    });
    businessLink.setAttribute("target", "_blank");
    fireEvent.click(businessLink);

    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("business");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.body).not.toHaveAttribute("data-inert");
    });
    expect(within(header).getByRole("link", { name: "Start a project" })).toHaveAttribute(
      "href",
      "/apply?audience=business",
    );
    expect(within(footer).getByRole("link", { name: "Start a project" })).toHaveAttribute(
      "href",
      "/apply?audience=business",
    );
  });

  it("server-renders a complete native mobile navigation when scripts are unavailable", () => {
    const markup = renderToStaticMarkup(
      <SiteShell initialTheme="light">
        <h1>Page title</h1>
      </SiteShell>,
    );

    expect(markup).toContain("<noscript>");
    expect(markup).toContain('data-testid="noscript-mobile-navigation"');
    expect(markup).toContain('aria-label="Mobile navigation fallback"');
    expect(markup).toContain(
      '[data-testid="mobile-navigation-trigger"]',
    );
    for (const [label, href] of [
      ["For ideas", "/for-founders"],
      ["For businesses", "/for-businesses"],
      ["How it works", "/how-we-create"],
      ["About", "/about"],
      ["Start a project", "/apply"],
    ]) {
      expect(markup).toContain(`href="${href}"`);
      expect(markup).toContain(`>${label}</a>`);
    }
  });

  it("opens and closes the mobile navigation from the keyboard with practical targets", async () => {
    const user = userEvent.setup();
    render(
      <SiteShell initialTheme="light">
        <h1>Page title</h1>
      </SiteShell>,
    );

    const trigger = screen.getByTestId("mobile-navigation-trigger");
    expect(trigger).toHaveClass("min-h-11", "min-w-11");

    trigger.focus();
    await user.keyboard("[Enter]");

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    await waitFor(() => {
      expect(
        within(dialog).getByRole("link", { name: "For ideas" }),
      ).toHaveFocus();
    });
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
    expect(screen.getByRole("link", { name: "Start a project" })).toHaveClass(
      "min-h-11",
    );

    await user.keyboard("[Escape]");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
  });
});
