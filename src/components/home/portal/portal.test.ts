import { startPortal } from "./portal";
import { BEATS } from "./timeline";

// jsdom has no WebGL, so this is the page as a browser without it shows it.

function page() {
  document.body.innerHTML = `<header></header><section id="hero"><canvas id="world"></canvas><div id="shade"></div>
    ${BEATS.map(({ id }) => `<div data-beat id="beat-${id}"><p data-unit>One</p><p data-unit>Two</p></div>`).join("")}<div id="track"></div></section>`;
  const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const part = find("#shade");
  return startPortal({
    walkers: () => ({ time: 0, world: 0 }),
    hero: find("#hero"), track: find("#track"), canvas: find("#world"), painting: document.createElement("canvas"),
    glass: part, float: part, shade: part, beats: Array.from(document.querySelectorAll<HTMLElement>("[data-beat]")),
    motes: () => 0, released: () => {}, hover: () => ({ y: 0, tilt: 0, poolX: 1, poolY: 1, poolLight: 1 }), paused: () => false, atWork: () => {},
  });
}

describe("a browser that cannot draw the world", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it("lays the story out flat with every word in place, and leaves it that way", async () => {
    const portal = page();
    await new Promise(resolve => setTimeout(resolve, 80)); // a few frames
    expect(document.querySelector("#hero")).toHaveAttribute("data-flat");
    const hidden = Array.from(document.querySelectorAll<HTMLElement>("[data-unit]")).filter(unit => unit.style.opacity || unit.style.transform);
    expect(hidden).toEqual([]);
    portal.dispose();
    expect(document.querySelector("#hero")).not.toHaveAttribute("data-flat");
  });
});
