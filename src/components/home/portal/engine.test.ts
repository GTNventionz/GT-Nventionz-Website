import { CASTS } from "./cast";
import { createEngine, OPENING, type Frame } from "./engine";
import { CREW, SCENES } from "./scenes";
import { COLUMN, SCREEN, SUNRISE } from "./timeline";

// jsdom has no WebGL, so the drawing itself is stubbed: these are about what is
// there to be drawn, and when. Each picture arrives only when the test says so.
const shown = vi.hoisted(() => [] as { tex?: unknown; alpha?: number; shadow?: number }[]);
const { sheet, path, walk, drawPeople, bendTo, whole, part, cut } = vi.hoisted(() => ({
  whole: vi.fn(), part: vi.fn(), cut: vi.fn(), sheet: vi.fn(), path: vi.fn(), walk: vi.fn(), drawPeople: vi.fn(), bendTo: vi.fn(),
}));
vi.mock("./gl", () => ({
  createGl: () => ({
    gl: new Proxy({}, { get: (_, key) => key === "createFramebuffer" ? () => ({}) : key === "texSubImage2D" ? part : typeof key === "string" && /^[A-Z_0-9]+$/.test(key) ? 1 : () => null }),
    compile() {}, sheet, pick() {}, bind() {}, buffer: () => ({}), texture: () => ({}), blend: { off() {}, over() {}, add() {}, screen() {} },
    fill(texture: { of?: string }, image: { src?: string; dataset?: DOMStringMap }) {
      texture.of = image.src ?? image.dataset?.picture;
      if (image instanceof HTMLCanvasElement && image.dataset.painting) whole();
    },
  }),
}));
vi.mock("./outlines", () => ({ measureOutlines: () => ({ texture: {}, fromGlass: () => 0 }) }));
vi.mock("./screens", () => ({ drawScreens: () => ({ sketch: { src: "sketch" }, app: { src: "app" }, stock: { src: "stock" }, reserved: { src: "reserved" } }),
  pages: () => ({ stock: { src: "stock again" }, reserved: { src: "reserved again" } }),
}));
vi.mock("./lights", () => ({ createLights: () => new Proxy({ path }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) }) }));
vi.mock("./figures", () => ({
  createFigures: () => ({
    flat: {}, corner: () => ({}),
    troupe: () => ({ bendTo, draw(moved: boolean, values: object, atlas: unknown) {
      drawPeople(moved, atlas);
      shown.push(values);
    } }),
    show(_: unknown, __: boolean, values: object) { shown.push(values); },
  }),
}));
vi.mock("../creators/scene.mjs", () => ({ createStairs: () => walk }));

const PEOPLE = [...SCENES[0].layers.map(layer => layer.picture), "table-heads", CREW.rail, ...CREW.groups.flatMap(group => [group.picture, `${group.cast}-heads`])];
const frame = (p: number): Frame => ({
  walkers: { time: 1, world: 1 },
  p, time: 1, dt: 1 / 60, hover: { y: 0, tilt: 0, poolX: 1, poolY: 1, poolLight: 1 }, motes: { time: 0, edge: 0 },
  hush: 0, top: 88, still: false, hold: false, dusk: { amount: 0, side: "left", edge: .4 }, lamp: 0,
});

describe("opening the glass", () => {
  let waiting: { name: string; arrive: () => void; fail: () => void }[] = [];
  beforeEach(() => {
    waiting = [];
    shown.length = 0;
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
      return {
        setTransform() {}, clearRect() {},
        drawImage: (image: HTMLImageElement) => { this.dataset.picture ??= image.src; if (image.dataset?.painting) cut(); },
      } as unknown as CanvasRenderingContext2D;
    });
    vi.stubGlobal("Image", class {
      src = ""; naturalWidth = 100;
      decode() { return new Promise<void>((arrive, fail) => waiting.push({ name: this.src.replace(/^.*\/|\.webp.*$/g, ""), arrive, fail: () => fail(new Error("lost")) })); }
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const settle = () => new Promise(resolve => setTimeout(resolve, 40));
  const start = () => {
    const engine = createEngine(document.createElement("canvas"), document.createElement("canvas"), () => {})!;
    engine.resize(1440, 900, { x: 700, y: 100, size: 700 });
    void engine.loadFirst();
    return engine;
  };

  it("waits until everyone the bulb shows is there, then draws them all at full strength", async () => {
    const engine = start();
    for (const picture of waiting) if (!PEOPLE.includes(picture.name)) picture.arrive();
    await settle();
    expect(engine.ready(0)).toBe(false);
    expect(waiting.map(picture => picture.name)).toEqual(expect.arrayContaining(PEOPLE));
    for (const picture of waiting) picture.arrive();
    await vi.waitFor(() => expect(engine.ready(0)).toBe(true));
    engine.draw(frame(.3));
    const seen = (name: string) => shown.filter(({ tex, shadow }) => !shadow && (tex as { of?: string })?.of?.includes(`/${name}.webp`));
    for (const name of PEOPLE.filter(name => !name.endsWith("-heads"))) {
      expect(seen(name).length, name).toBeGreaterThan(0);
      for (const { alpha } of seen(name)) expect(alpha, name).toBeGreaterThan(.85); // the hologram itself flickers a little
    }
    engine.stop();
  });

  it("draws the shared stair sample once, even on the first frame back", async () => {
    const engine = start();
    for (const picture of waiting) picture.arrive();
    await vi.waitFor(() => expect(engine.ready(0)).toBe(true));
    const entering = { ...frame(.1), walkers: { time: 12.5, world: .5 } };
    engine.draw(entering);
    engine.draw(entering);
    expect(walk).toHaveBeenCalledExactlyOnceWith(expect.anything(), 12.5, .5);
    engine.draw({ ...frame(.6), walkers: { time: 19, world: 1 } });
    engine.draw({ ...frame(.12), walkers: { time: 25.75, world: .7 } });
    expect(walk).toHaveBeenLastCalledWith(expect.anything(), 25.75, .7);
    engine.stop();
  });

  it("copies only where the painting moves, and nothing in the frames that paint it", () => {
    const painting = Object.assign(document.createElement("canvas"), { width: 1880, height: 1880 });
    painting.dataset.painting = "1";
    const engine = createEngine(document.createElement("canvas"), painting, () => {})!;
    engine.resize(1440, 900, { x: 700, y: 100, size: 700 });
    engine.draw(frame(0));
    expect(whole).toHaveBeenCalledTimes(1);
    engine.draw(frame(0));
    engine.draw(frame(.05));
    expect(whole).toHaveBeenCalledTimes(1);
    expect(part).toHaveBeenCalledTimes(2);
    for (const p of [.06, .1, .15]) {
      const before = part.mock.calls.length;
      cut.mockClear();
      engine.draw({ ...frame(p), hold: true });
      expect(part).toHaveBeenCalledTimes(before);
      expect(cut).toHaveBeenCalledTimes(1);
      engine.draw(frame(p + .01));
      expect(part).toHaveBeenCalledTimes(before + 1);
      expect(cut).toHaveBeenCalledTimes(1); // the piece cut out in the frame before
    }
    painting.width = painting.height = 1254;
    engine.draw(frame(.1)); // another size needs all of it
    expect(whole).toHaveBeenCalledTimes(2);
    engine.draw({ ...frame(0), still: true });
    expect(whole).toHaveBeenCalledTimes(3);
    // After the opening all of it goes over for two seconds, or once if you scroll straight in.
    engine.dim();
    engine.draw(frame(0));
    engine.draw(frame(.02));
    engine.draw(frame(.1));
    expect(whole).toHaveBeenCalledTimes(6);
    engine.draw(frame(.12));
    expect(whole).toHaveBeenCalledTimes(6);
    engine.stop();
  });

  it("holds the path, walkers and conversations still under reduced motion", async () => {
    const engine = start();
    for (const picture of waiting) picture.arrive();
    await vi.waitFor(() => expect(engine.ready(0)).toBe(true));
    engine.draw(frame(3));
    expect(path).toHaveBeenCalled();
    expect(walk).toHaveBeenCalled();
    expect(bendTo).toHaveBeenCalled();
    expect(sheet).toHaveBeenCalledWith("scene", expect.objectContaining({ hasLive: { int: 1 } }));

    vi.clearAllMocks();
    engine.draw({ ...frame(3), still: true, time: 7 });
    expect(path).not.toHaveBeenCalled();
    expect(walk).not.toHaveBeenCalled();
    expect(sheet).toHaveBeenCalledWith("scene", expect.objectContaining({ hasLive: { int: 0 }, t: 0 }));
    expect(bendTo).not.toHaveBeenCalled();
    expect(drawPeople).toHaveBeenCalled();
    for (const [moved, atlas] of drawPeople.mock.calls) {
      expect(moved).toBe(false);
      expect(atlas).toBeDefined();
    }
    engine.stop();
  });

  it("starts the story of the phone when you arrive, and holds the first page while the sketch becomes the app", async () => {
    const engine = start(), { draw } = CASTS.business;
    for (let round = 0; round < 12; round++) { waiting.splice(0).forEach(({ arrive }) => arrive()); await settle(); }
    void engine.loadRest(() => 2);
    for (let round = 0; round < 12; round++) { waiting.splice(0).forEach(({ arrive }) => arrive()); await settle(); }
    const poses = (p: number, time: number) => { engine.draw({ ...frame(p), time }); return bendTo.mock.lastCall!; };
    const turns = (list: { turn?: number }[]) => list.map(({ turn = 0 }) => +turn.toFixed(5)), at = (t: number) => turns(draw(t, { x: 0, y: 0 }).poses);
    expect(turns(poses(8.4, 100)[0])).toEqual(at(OPENING));
    expect(turns(poses(8.4, 101)[0])).toEqual(at(OPENING + 1));
    expect(shown.findLast(values => "stock" in values)).toMatchObject({ stock: { of: "stock" }, reserved: { of: "reserved" } });
    expect(poses(8.4, 105)[2]).toMatchObject({ slide: 1, fade: 0 });
    expect(poses(SCREEN[1], 105)[2].fade).toBe(1); // on the way back to the sketch
    poses(5.95, 106);
    poses(5.95, 107);
    expect(turns(poses(8.4, 200)[0])).toEqual(at(OPENING));
    // Someone who scrolls slowly still sees his finger change the page, from the first touch on.
    poses(5.95, 201);
    poses(5.95, 202);
    let before = 0, touched = false;
    for (let i = 0; i < 60 * 14; i++) {
      const demo = poses(Math.min(8.4, 7.2 + 1.2 * i / 600), 300 + i / 60)[2], page = demo.slide * (1 - demo.fade);
      if (page > before && before === 0) touched = demo.touch > .5;
      if (page > 0) expect(touched, "a page came by itself after " + i / 60).toBe(true);
      before = page;
    }
    expect(touched).toBe(true);
  });

  it("writes the pages of the phone again in the page's own letters, should those come late", async () => {
    vi.stubGlobal("document", Object.assign(document, { fonts: { status: "loading", ready: Promise.resolve() } }));
    const engine = start();
    for (let round = 0; round < 12; round++) { waiting.splice(0).forEach(({ arrive }) => arrive()); await settle(); }
    engine.draw(frame(1.6));
    expect(shown.find(values => "stock" in values)).toMatchObject({ stock: { of: "stock again" }, reserved: { of: "reserved again" } });
    Reflect.deleteProperty(document, "fonts");
  });

  it("keeps the guide moving across the column and sunrise cuts", async () => {
    const engine = start();
    for (const picture of waiting) picture.arrive();
    await vi.waitFor(() => expect(engine.ready(0)).toBe(true));
    vi.stubGlobal("Image", class { naturalWidth = 100; async decode() {} });
    await engine.loadRest(() => 2);
    for (const [place, cut] of [[0, COLUMN[0]], [2, SUNRISE[0]]]) {
      const guide = (p: number) => {
        path.mockClear();
        engine.draw(frame(p));
        return path.mock.calls.find(([line]) => line === SCENES[place].path)![2];
      };
      const before = guide(cut - .001), after = guide(cut + .001);
      expect(before).toBeGreaterThan(0);
      expect(after).toBeGreaterThan(before);
      expect(after - before).toBeLessThan(.01);
    }
    engine.stop();
  });

  it("still opens when one of those pictures cannot be had", async () => {
    vi.useFakeTimers();
    const engine = start();
    for (let tries = 0; tries < 4; tries++) {
      for (const picture of waiting.splice(0)) (picture.name === "table" ? picture.fail : picture.arrive)();
      await vi.advanceTimersByTimeAsync(3000);
    }
    expect(engine.ready(0)).toBe(true);
    engine.stop();
  });
});
