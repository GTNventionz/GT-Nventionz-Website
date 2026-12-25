import { startStudio } from "./studio";

const draw = vi.hoisted(() => vi.fn());
vi.mock("./scene.mjs", () => ({ createScene: () => draw }));

afterEach(() => {
  vi.unstubAllGlobals();
  draw.mockClear();
});

it.each(["late", "failed", "reduced"])("shows the still painting when the sheet is %s", async mode => {
  let tick: FrameRequestCallback;
  const show = vi.fn(), fail = vi.fn(), slide = vi.fn(), still = vi.fn();
  const sheet = Promise.withResolvers<void>();
  const requested: string[] = [];
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => { tick = fn; return 1; });
  vi.stubGlobal("fetch", async () => new Response(new Blob()));
  vi.stubGlobal("URL", { createObjectURL: () => "blob:studio", revokeObjectURL() {} });
  vi.stubGlobal("Image", class {
    src = "";
    async decode() {
      requested.push(this.src);
      if (this.src.endsWith("heads.webp")) return sheet.promise;
    }
  });
  vi.stubGlobal("matchMedia", () => ({ matches: mode === "reduced", addEventListener() {}, removeEventListener() {} }));
  const canvas = document.createElement("canvas");
  vi.spyOn(canvas, "getContext").mockReturnValue({ drawImage: still } as unknown as CanvasRenderingContext2D);
  const studio = startStudio(canvas, document.createElementNS("http://www.w3.org/2000/svg", "path"), show, fail, slide);
  try {
    await vi.waitFor(() => expect(requested).toContain("blob:studio"));
    if (mode === "failed") sheet.reject(Error("missing"));
    for (let ms = 100; ms <= 1500; ms += 50) tick!(ms);
    expect(show).toHaveBeenCalledOnce();
    expect(still).toHaveBeenCalled();
    expect(slide).toHaveBeenCalledOnce();
    expect(draw).not.toHaveBeenCalled();
    if (mode === "reduced") expect(requested).toEqual(["blob:studio"]);
    else expect(requested[0]).toBe("/hero/creators/heads.webp");
    if (mode === "late") {
      sheet.resolve();
      await vi.waitFor(() => expect(draw).toHaveBeenCalled());
      expect(draw.mock.lastCall![2]).toBeGreaterThanOrEqual(10);
    }
    expect(fail).not.toHaveBeenCalled();
  } finally {
    studio.dispose();
  }
});
