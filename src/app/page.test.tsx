import { render, screen } from "@testing-library/react";
import { SiteShell } from "@/components/layout/site-shell";
import HomePage from "./page";

describe("HomePage", () => {
  it("introduces GT Nventionz as a creation partner", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "The future needs creators." }),
    ).toBeInTheDocument();
  });

  it("leaves the sole main landmark to SiteShell", () => {
    render(
      <SiteShell initialTheme="light">
        <HomePage />
      </SiteShell>,
    );

    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});
