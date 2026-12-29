import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  it("uses the full-opacity focus token for keyboard visibility", () => {
    render(<ThemeToggle initialTheme="light" />);

    expect(screen.getByTestId("theme-toggle")).toHaveClass(
      "focus-visible:ring-[3px]",
      "focus-visible:ring-ring",
      "min-w-11",
      "px-0",
      "min-[360px]:px-4",
    );
    expect(screen.getByText("Dark")).toHaveClass(
      "hidden",
      "min-[360px]:inline",
    );
  });

  it("names its state and persists an explicit dark selection", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle initialTheme="light" />);

    const toggle = screen.getByTestId("theme-toggle");
    expect(toggle).toHaveAccessibleName("Switch to Midnight Cobalt dark mode");

    await user.click(toggle);

    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(document.cookie).toContain("gt-theme=dark");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  it("anchors the theme reveal to the center of the toggle", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle initialTheme="light" />);

    const toggle = screen.getByTestId("theme-toggle");
    vi.spyOn(toggle, "getBoundingClientRect").mockReturnValue({
      x: 960,
      y: 24,
      left: 960,
      top: 24,
      right: 1080,
      bottom: 68,
      width: 120,
      height: 44,
      toJSON: () => undefined,
    });

    await user.click(toggle);

    expect(document.documentElement).toHaveStyle({
      "--theme-transition-x": "1020px",
      "--theme-transition-y": "46px",
    });
  });
});
