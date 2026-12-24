import { brand } from "./brand";
import { applicationsEmail, primaryRoutes, supportingRoutes } from "./site";

it("spells the address for applications like the company's name", () => {
  expect(applicationsEmail).toBe(`${brand.name.replace(" ", "").toLowerCase()}@gmail.com`);
});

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

  it("marks only Founder and Business routes as explicit audience choices", () => {
    expect(primaryRoutes).toEqual([
      expect.objectContaining({
        href: "/for-founders",
        audience: "founder",
      }),
      expect.objectContaining({
        href: "/for-businesses",
        audience: "business",
      }),
      expect.not.objectContaining({ audience: expect.anything() }),
      expect.not.objectContaining({ audience: expect.anything() }),
      expect.not.objectContaining({ audience: expect.anything() }),
    ]);
  });
});
