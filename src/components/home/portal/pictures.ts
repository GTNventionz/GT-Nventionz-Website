// Loads the painted pictures, tries again when one fails, and remembers when
// each arrived so it can fade in.
import type { Gl } from "./gl";
import { BUSINESS_FULL, FOUNDERS_FULL } from "./scenes";

const ASSETS = "/world/";
const TRIES = 3;
export type Picture = { texture: WebGLTexture; width: number; born: number };
type Options = { mip?: boolean; clear?: boolean };

// The small and phone bodies have holes inside the outlines of the
// collars and the guide's tail. Restore these areas once before mipmapping.
const repairs = {
  founders: { full: FOUNDERS_FULL, areas: [[280, 560, 160, 132], [508, 622, 180, 176], [1126, 590, 112, 98]] },
  business: { full: BUSINESS_FULL, areas: [[366, 366, 114, 110], [574, 300, 144, 116], [1052, 300, 166, 146]] },
};

function restore(image: HTMLImageElement, body: HTMLImageElement, group: keyof typeof repairs, phone: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return image;
  ctx.drawImage(image, 0, 0);
  const { full, areas } = repairs[group];
  const scale = phone ? full.scale : canvas.width / 1536;
  const [x, y] = phone ? full.offset : [0, 0];
  const source = body.naturalWidth / 1536;
  for (const [left, top, w, h] of areas) {
    ctx.drawImage(body, left * source, top * source, w * source, h * source,
      x + left * scale, y + top * scale, w * scale, h * scale);
  }
  return canvas;
}

// arrived: hears about every picture, so a page that stands still can draw it.
export function createPictures(g: Gl, arrived: () => void) {
  const here = new Map<string, Picture>(), coming = new Map<string, Promise<void>>();
  let gone = false;

  async function get(name: string, { mip = true, clear }: Options) {
    for (let n = 1; ; n++) {
      const retry = n > 1 ? `?try=${n}` : "";
      const image = new Image();
      image.src = `${ASSETS}${name}.webp${retry}`;
      const [group, size] = name.split("-");
      let source: HTMLImageElement | HTMLCanvasElement = image;
      try {
        if ((group === "founders" || group === "business") && (size === "full" || size === "small")) {
          const body = new Image();
          body.src = `${ASSETS}${group}.webp${retry}`;
          // A missing repair must not prevent the rest of the cast appearing.
          const [, available] = await Promise.all([image.decode(), body.decode().then(() => true, () => false)]);
          if (available && !gone) source = restore(image, body, group, size === "full");
        } else await image.decode();
      } catch (problem) {
        if (gone || n === TRIES) throw problem;
        await new Promise(resolve => setTimeout(resolve, 700 * n));
        continue;
      }
      if (gone) return;
      const texture = g.texture({ mip });
      g.fill(texture, source, { mip, clear });
      here.set(name, { texture, width: image.naturalWidth, born: performance.now() });
      arrived();
      return;
    }
  }
  return {
    load(name: string, options: Options = {}) {
      const known = coming.get(name);
      if (known) return known;
      const made = get(name, options);
      coming.set(name, made);
      made.catch(() => coming.delete(name)); // ask again next time
      return made;
    },
    get: (name: string) => here.get(name),
    has: (name: string) => here.has(name),
    dispose() { gone = true; },
  };
}
