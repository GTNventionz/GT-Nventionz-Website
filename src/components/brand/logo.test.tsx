import { render, screen } from "@testing-library/react";
import { Logo } from "./logo";

describe("Logo", () => {
  it("keeps one invariant accessible image name", () => {
    render(<Logo />);

    const namedImages = screen.getAllByRole("img", { name: "GT Nventionz" });

    expect(namedImages).toHaveLength(1);
    expect(namedImages[0]).toHaveAttribute("aria-label", "GT Nventionz");
    expect(namedImages[0]).toHaveAttribute("role", "img");
    expect(
      namedImages[0].querySelectorAll('img[aria-hidden="true"][alt=""]'),
    ).toHaveLength(1);
  });

  it("shows the gold logo, which needs the black header behind it", () => {
    render(<Logo />);

    const image = document.querySelector('img[aria-hidden="true"]');

    expect(image?.getAttribute("src")).toContain(
      "gt-nventionz-logo-gold-on-dark.svg",
    );
  });
});
