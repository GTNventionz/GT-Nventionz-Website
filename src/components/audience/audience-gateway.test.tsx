import { render, screen } from "@testing-library/react";
import { AudienceGateway } from "./audience-gateway";
import { AudiencePreferenceProvider } from "./audience-preference-provider";

describe("AudienceGateway", () => {
  it("renders equal, keyboard-visible, practical targets for both explicit paths", () => {
    render(
      <AudiencePreferenceProvider>
        <AudienceGateway />
      </AudiencePreferenceProvider>,
    );

    const founderLink = screen.getByRole("link", {
      name: /I have an idea/,
    });
    const businessLink = screen.getByRole("link", {
      name: /I have a business/,
    });

    expect(founderLink).toHaveAttribute("href", "/for-founders");
    expect(businessLink).toHaveAttribute("href", "/for-businesses");
    expect(founderLink).toHaveClass(
      "min-h-64",
      "focus-visible:ring-[3px]",
      "focus-visible:ring-ring",
    );
    expect(businessLink).toHaveClass(
      "min-h-64",
      "focus-visible:ring-[3px]",
      "focus-visible:ring-ring",
    );
  });
});
