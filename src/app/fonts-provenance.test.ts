import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { cabin, inter } from "./fonts";

vi.mock("next/font/local", () => ({ default: (options: unknown) => options }));

const fonts = [
  {
    file: "cabin.woff2",
    hash: "f51448b0b7f024d139fb7598d21b4e06e8174268ac93fc26cc2d4196144cb672",
  },
  {
    file: "inter.woff2",
    hash: "7607354f1c7c3affaa83d5efbc70b35528d5f4a9d2976f5537c21a5ffc9caa90",
  },
  {
    file: "bricolage-grotesque-latin-variable.woff2",
    hash: "4875ba95159b7505ee6fe627c30275cfcb0215f0008038ca6b343acb30e844e6",
  },
  {
    file: "instrument-sans-latin-variable.woff2",
    hash: "418bedee5b284c5dbf3f82b1d941ec62cbe10e374e127c20c9a53e5139a78ca1",
  },
] as const;

describe("local font provenance", () => {
  it("configures the local Cabin and Inter files with their full weight ranges", () => {
    expect(cabin).toMatchObject({
      src: "../../public/fonts/cabin.woff2",
      variable: "--font-cabin",
      weight: "400 700",
      style: "normal",
      display: "swap",
    });
    expect(inter).toMatchObject({
      src: "../../public/fonts/inter.woff2",
      variable: "--font-inter",
      weight: "100 900",
      style: "normal",
      display: "swap",
    });
  });

  it("pins the active and legacy files to their documented hashes", () => {
    const provenance = readFileSync(
      resolve(process.cwd(), "docs/licenses/open-fonts.md"),
      "utf8",
    );

    for (const font of fonts) {
      const source = readFileSync(
        resolve(process.cwd(), "public/fonts", font.file),
      );
      const digest = createHash("sha256").update(source).digest("hex");

      expect(digest, font.file).toBe(font.hash);
      expect(provenance).toContain(`public/fonts/${font.file}`);
      expect(provenance).toContain(font.hash);
    }
  });
});
