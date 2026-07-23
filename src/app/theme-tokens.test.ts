import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const stylesheet = readFileSync(
  resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
);

function declarationBlock(selector: string): string {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = stylesheet.match(
    new RegExp(`${escapedSelector}\\s*\\{([\\s\\S]*?)\\n\\}`),
  );

  if (!match?.[1]) {
    throw new Error(`Missing CSS declaration block for ${selector}`);
  }

  return match[1];
}

function customProperty(block: string, property: string): string {
  const match = block.match(
    new RegExp(`--${property}:\\s*([^;]+);`),
  );

  if (!match?.[1]) {
    throw new Error(`Missing --${property}`);
  }

  return match[1].trim();
}

function relativeLuminance(hex: string): number {
  const channels = hex
    .replace("#", "")
    .match(/.{2}/g)
    ?.map((channel) => Number.parseInt(channel, 16) / 255);

  if (!channels || channels.length !== 3) {
    throw new Error(`Expected a six-digit hex colour, received ${hex}`);
  }

  const [red, green, blue] = channels.map((channel) =>
    channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4,
  );

  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

describe("Ion action theme tokens", () => {
  it("exports named Tailwind colours for the action foreground and hover state", () => {
    const theme = declarationBlock("@theme inline");

    expect(customProperty(theme, "color-ion")).toBe("var(--ion)");
    expect(customProperty(theme, "color-ion-foreground")).toBe(
      "var(--ion-foreground)",
    );
    expect(customProperty(theme, "color-ion-hover")).toBe(
      "var(--ion-hover)",
    );
  });

  it.each([":root", 'html[data-theme="dark"]'])(
    "keeps default and hover Ion actions AA-contrast-correct in %s",
    (selector) => {
      const theme = declarationBlock(selector);
      const foreground = customProperty(theme, "ion-foreground");

      expect(
        contrastRatio(customProperty(theme, "ion"), foreground),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(customProperty(theme, "ion-hover"), foreground),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});
