import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const provenancePath = resolve(
  process.cwd(),
  "docs/licenses/shark-ui.md",
);

const sources = [
  [
    "button",
    "da250c7204318a8791d46485c5db84a468c0f36bb3d72993ed635236f7ac19d7",
  ],
  [
    "spinner",
    "097c9c04d7a12c9d230799af55e9062a8ddb9fc074270b1766294a1005d66f96",
  ],
  [
    "dialog",
    "fa8108478a737bdc0886c8bc51a4e415c34df2413037820a81ddc068d90d95d2",
  ],
  [
    "scroll-area",
    "92f25d9196517151cf482a5b43035e5d8e69af680bf9e50eb34c72ad459affd6",
  ],
  [
    "sheet",
    "199e09c6ac8bd8d9408c639332fe0f84a23642a1cf06b88ea3cf5797b052dc7a",
  ],
  [
    "skip-nav",
    "a14e6e7f33ab5df48762eb83b40f1c9141036bc9b3a6722d22ba8bcb89072927",
  ],
] as const;

describe("Shark UI provenance", () => {
  it("pins every vendored source and retains the upstream MIT notice", () => {
    const provenance = readFileSync(provenancePath, "utf8");

    expect(provenance).toContain(
      "de39e6c4b35fe969e60f3d33b3787e18067f6bcd",
    );
    expect(provenance).toContain(
      "943ff21ca162b8e9d85427a5efb3a3be6d3e9f6e149c7154b588edd168049b6b",
    );
    expect(provenance).toContain("Copyright (c) 2026 Vinicius Vicentini");

    for (const [name, hash] of sources) {
      expect(provenance).toContain(
        `https://shark.vini.one/r/${name}.json`,
      );
      expect(provenance).toContain(hash);
      expect(
        readFileSync(
          resolve(process.cwd(), `src/components/ui/${name}.tsx`),
          "utf8",
        ),
      ).not.toHaveLength(0);
    }
  });
});
