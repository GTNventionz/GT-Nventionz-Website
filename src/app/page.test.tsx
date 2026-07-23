import { render, screen } from "@testing-library/react";
import HomePage from "./page";

describe("HomePage", () => {
  it("introduces GT Nventionz as a creation partner", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "The future needs creators." }),
    ).toBeInTheDocument();
  });
});
