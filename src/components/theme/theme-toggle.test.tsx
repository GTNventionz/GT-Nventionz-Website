import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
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
});
