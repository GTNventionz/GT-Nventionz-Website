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
});
