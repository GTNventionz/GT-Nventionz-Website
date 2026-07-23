import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SiteShell } from "./site-shell";

describe("SiteShell", () => {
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
    expect(screen.getByTestId("desktop-navigation")).toHaveAccessibleName(
      "Primary navigation",
    );
    expect(screen.getByTestId("mobile-navigation-trigger")).toHaveAccessibleName(
      "Open navigation",
    );
    expect(screen.getByRole("link", { name: "About" })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
    expect(screen.getByRole("link", { name: "Terms" })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
    expect(screen.queryByRole("link", { name: "Possibilities" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Founders" }),
    ).toHaveAttribute("href", "/for-founders");
    expect(
      screen.getByRole("link", { name: "Businesses" }),
    ).toHaveAttribute("href", "/for-businesses");
    expect(
      screen.getByRole("link", { name: "How We Create" }),
    ).toHaveAttribute("href", "/how-we-create");
    expect(screen.getByTestId("site-main")).toContainElement(
      screen.getByRole("heading", { name: "Page title" }),
    );
    expect(screen.getByTestId("site-footer")).toBeInTheDocument();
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
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    });
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
    expect(screen.getByRole("link", { name: "Apply to build with us" })).toHaveClass(
      "min-h-11",
    );

    await user.keyboard("[Escape]");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
  });
});
