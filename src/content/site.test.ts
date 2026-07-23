import { primaryRoutes, supportingRoutes } from "./site";

describe("site routes", () => {
  it("keeps conversion and supporting routes directly reachable", () => {
    expect(primaryRoutes.map((route) => route.href)).toEqual([
      "/for-founders",
      "/for-businesses",
      "/how-we-create",
      "/about",
      "/apply",
    ]);
    expect(supportingRoutes.map((route) => route.href)).toEqual([
      "/privacy",
      "/terms",
      "/accessibility",
    ]);
  });

  it("keeps Possibilities absent while the empty launch gate is closed", () => {
    expect(primaryRoutes).not.toContainEqual(
      expect.objectContaining({ href: "/possibilities" }),
    );
  });
});
