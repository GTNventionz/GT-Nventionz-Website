import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MouseEventHandler } from "react";
import { vi } from "vitest";
import { AUDIENCE_SESSION_KEY } from "@/lib/audience";
import { AudienceApplyLink } from "./audience-apply-link";
import { AudiencePathLink } from "./audience-path-link";
import {
  AudiencePreferenceProvider,
  useAudiencePreference,
} from "./audience-preference-provider";

function ApplyHrefProbe({
  observedHrefs,
}: {
  observedHrefs: string[];
}) {
  const { applyHref } = useAudiencePreference();
  observedHrefs.push(applyHref);

  return <span data-testid="apply-href">{applyHref}</span>;
}

function PreferenceHarness({
  pathOnClick,
  explicitApplyOnClick,
}: {
  pathOnClick?: MouseEventHandler<HTMLAnchorElement>;
  explicitApplyOnClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <AudiencePreferenceProvider>
      <AudiencePathLink
        audience="founder"
        href="/for-founders"
        onClick={pathOnClick}
      >
        I have an idea
      </AudiencePathLink>
      <AudienceApplyLink>Apply</AudienceApplyLink>
      <AudienceApplyLink
        audience="business"
        onClick={explicitApplyOnClick}
      >
        Apply as business
      </AudienceApplyLink>
    </AudiencePreferenceProvider>
  );
}

describe("AudiencePreferenceProvider", () => {
  const preventLinkNavigation = (event: MouseEvent) => {
    if ((event.target as Element).closest("a")) {
      event.preventDefault();
    }
  };

  beforeEach(() => {
    window.addEventListener("click", preventLinkNavigation);
  });

  afterEach(() => {
    window.removeEventListener("click", preventLinkNavigation);
  });

  it("records a path choice and updates shared application links", async () => {
    const user = userEvent.setup();
    render(<PreferenceHarness />);

    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply",
    );

    await user.click(screen.getByRole("link", { name: "I have an idea" }));

    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("founder");
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply?audience=founder",
    );
    expect(
      screen.getByRole("link", { name: "Apply as business" }),
    ).toHaveAttribute("href", "/apply?audience=business");
  });

  it("restores a valid pre-seeded choice after the generic initial render", async () => {
    const observedHrefs: string[] = [];
    window.sessionStorage.setItem(AUDIENCE_SESSION_KEY, "business");

    render(
      <AudiencePreferenceProvider>
        <ApplyHrefProbe observedHrefs={observedHrefs} />
      </AudiencePreferenceProvider>,
    );

    expect(observedHrefs[0]).toBe("/apply");
    await waitFor(() => {
      expect(screen.getByTestId("apply-href")).toHaveTextContent(
        "/apply?audience=business",
      );
    });
  });

  it("keeps state usable when session storage writes throw", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });
    render(<PreferenceHarness />);

    await user.click(screen.getByRole("link", { name: "I have an idea" }));

    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply?audience=founder",
    );
  });

  it("keeps the generic path when session storage reads throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });

    render(<PreferenceHarness />);

    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply",
    );
  });

  it("runs a path link caller first and preserves a cancelled choice", async () => {
    const user = userEvent.setup();
    const events: string[] = [];
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    render(
      <PreferenceHarness
        pathOnClick={(event) => {
          events.push("caller");
          event.preventDefault();
        }}
      />,
    );

    await user.click(screen.getByRole("link", { name: "I have an idea" }));

    expect(events).toEqual(["caller"]);
    expect(setItem).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply",
    );
  });

  it("keeps an explicit application href without persisting a cancelled choice", async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    render(
      <PreferenceHarness
        explicitApplyOnClick={(event) => event.preventDefault()}
      />,
    );

    const explicitApply = screen.getByRole("link", {
      name: "Apply as business",
    });
    expect(explicitApply).toHaveAttribute(
      "href",
      "/apply?audience=business",
    );

    await user.click(explicitApply);

    expect(setItem).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply",
    );
  });

  it("persists a non-cancelled explicit application choice", async () => {
    const user = userEvent.setup();
    render(<PreferenceHarness />);

    await user.click(
      screen.getByRole("link", { name: "Apply as business" }),
    );

    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("business");
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply?audience=business",
    );
  });
});
