import { render, screen } from "@testing-library/react";
import { Logo } from "./logo";

describe("Logo", () => {
  it.each(["light", "dark"] as const)(
    "keeps one invariant accessible image name in the %s theme",
    (preloadTheme) => {
      render(<Logo preloadTheme={preloadTheme} />);

      const namedImages = screen.getAllByRole("img", {
        name: "GT Nventionz",
      });

      expect(namedImages).toHaveLength(1);
      expect(namedImages[0]).toHaveAttribute("aria-label", "GT Nventionz");
      expect(namedImages[0]).toHaveAttribute("role", "img");
      expect(
        namedImages[0].querySelectorAll('img[aria-hidden="true"][alt=""]'),
      ).toHaveLength(2);
    },
  );

  it("shows the black logo on light and the gold-bulb logo on dark", () => {
    render(<Logo />);

    const sources = Array.from(
      document.querySelectorAll<HTMLImageElement>('img[aria-hidden="true"]'),
    ).map((image) => image.getAttribute("src") ?? "");

    expect(sources).toHaveLength(2);
    expect(sources[0]).toContain("gt-nventionz-logo-light.svg");
    expect(sources[1]).toContain("gt-nventionz-logo-gold-on-dark.svg");
  });
});
