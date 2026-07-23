import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const fonts = [
  {
    file: "bricolage-grotesque-latin-variable.woff2",
    hash: "4875ba95159b7505ee6fe627c30275cfcb0215f0008038ca6b343acb30e844e6",
    weight: 'weight: "500 600"',
  },
  {
    file: "instrument-sans-latin-variable.woff2",
    hash: "418bedee5b284c5dbf3f82b1d941ec62cbe10e374e127c20c9a53e5139a78ca1",
    weight: 'weight: "400 500"',
  },
] as const;

describe("local font provenance", () => {
  it("pins the optimized files, documentation, and configured weight ranges", () => {
    const provenance = readFileSync(
      resolve(process.cwd(), "docs/licenses/open-fonts.md"),
      "utf8",
    );
    const configuration = readFileSync(
      resolve(process.cwd(), "src/app/fonts.ts"),
      "utf8",
    );

    for (const font of fonts) {
      const source = readFileSync(
        resolve(process.cwd(), "public/fonts", font.file),
      );
      const digest = createHash("sha256").update(source).digest("hex");

      expect(digest).toBe(font.hash);
      expect(provenance).toContain(font.hash);
      expect(configuration).toContain(font.weight);
    }
  });
});
