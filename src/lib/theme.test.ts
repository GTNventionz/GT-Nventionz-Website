import { resolveTheme, THEME_COOKIE, THEMES } from "./theme";

describe("theme contract", () => {
  it("uses light on first visit and for invalid cookie values", () => {
    expect(resolveTheme(undefined)).toBe("light");
    expect(resolveTheme("system")).toBe("light");
  });

  it("honours only explicit supported selections", () => {
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
    expect(THEMES).toEqual(["light", "dark"]);
    expect(THEME_COOKIE).toBe("gt-theme");
  });
});
