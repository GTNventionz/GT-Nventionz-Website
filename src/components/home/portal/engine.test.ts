import { createEngine, type Frame } from "./engine";
import { CREW, SCENES } from "./scenes";

// jsdom has no WebGL, so the drawing itself is stubbed: these are about what is
// there to be drawn, and when. Each picture arrives only when the test says so.
const shown = vi.hoisted(() => [] as { tex?: unknown; alpha?: number; shadow?: number }[]);
vi.mock("./gl", () => ({
  createGl: () => ({
    gl: new Proxy({}, { get: (_, key) => key === "createFramebuffer" ? () => ({}) : typeof key === "string" && /^[A-Z_0-9]+$/.test(key) ? 1 : () => null }),
    compile() {}, sheet() {}, pick() {}, bind() {}, buffer: () => ({}), texture: () => ({}), blend: { off() {}, over() {}, add() {}, screen() {} },
    fill(texture: { of?: string }, image: { src?: string }) { texture.of = image.src; },
  }),
}));
vi.mock("./outlines", () => ({ measureOutlines: () => ({ texture: {}, fromGlass: () => 0 }) }));
vi.mock("./screens", () => ({ drawScreens: () => ({ sketch: {}, app: {} }) }));
vi.mock("./lights", () => ({ createLights: () => new Proxy({}, { get: () => () => {} }) }));
vi.mock("./figures", () => ({
  createFigures: () => ({ flat: {}, make: () => ({}), troupe: () => ({ body: {}, face: {}, feel() {} }), bendTo() {}, show(_: unknown, __: boolean, values: { tex?: unknown; alpha?: number; shadow?: number }) { shown.push(values); } }),
}));
const walk = vi.hoisted(() => vi.fn());
vi.mock("../creators/scene.mjs", () => ({ createStairs: () => walk }));

const PEOPLE = [...SCENES[0].layers.map(layer => layer.picture), "table-heads", CREW.rail, ...CREW.groups.map(group => group.picture)];
const frame = (p: number): Frame => ({
  walkers: { time: 1, world: 1 },
  p, time: 1, dt: 1 / 60, hover: { y: 0, tilt: 0, poolX: 1, poolY: 1, poolLight: 1 }, motes: { time: 0, edge: 0 },
  hush: 0, top: 88, still: false, dusk: { amount: 0, side: "left", edge: .4 }, lamp: 0,
});

describe("opening the glass", () => {
  let waiting: { name: string; arrive: () => void; fail: () => void }[] = [];
  beforeEach(() => {
    waiting = [];
    shown.length = 0;
    walk.mockClear();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      setTransform() {}, clearRect() {},
    } as unknown as CanvasRenderingContext2D);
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
    for (const name of PEOPLE.filter(name => name !== "table-heads")) {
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
    engine.draw({ ...frame(.1), still: true });
    expect(walk).toHaveBeenCalledTimes(3);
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
