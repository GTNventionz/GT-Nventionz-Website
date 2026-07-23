import {
  applicationHref,
  AUDIENCE_PATHS,
  AUDIENCE_SESSION_KEY,
  isAudiencePath,
} from "./audience";

describe("audience contract", () => {
  it("recognises only the two supported paths", () => {
    expect(AUDIENCE_PATHS).toEqual(["founder", "business"]);
    expect(isAudiencePath("founder")).toBe(true);
    expect(isAudiencePath("business")).toBe(true);
    expect(isAudiencePath("visitor")).toBe(false);
    expect(isAudiencePath(null)).toBe(false);
  });

  it("exports the session key used by audience preference controls", () => {
    expect(AUDIENCE_SESSION_KEY).toBe("gt-audience-path");
  });

  it("creates path-aware application URLs without inventing a default", () => {
    expect(applicationHref(null)).toBe("/apply");
    expect(applicationHref("founder")).toBe("/apply?audience=founder");
    expect(applicationHref("business")).toBe("/apply?audience=business");
  });
});
