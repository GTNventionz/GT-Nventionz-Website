// Loads the painted pictures, tries again when one fails, and remembers when
// each arrived so it can fade in.
import type { Gl } from "./gl";

const ASSETS = "/world/";
const TRIES = 3;
export type Picture = { texture: WebGLTexture; width: number; born: number };
type Options = { mip?: boolean; clear?: boolean };

// arrived: hears about every picture, so a page that stands still can draw it.
export function createPictures(g: Gl, arrived: () => void) {
  const here = new Map<string, Picture>(), coming = new Map<string, Promise<void>>();
  let gone = false;

  async function get(name: string, { mip = true, clear }: Options) {
    for (let n = 1; ; n++) {
      const image = new Image();
      image.src = `${ASSETS}${name}.webp${n > 1 ? `?try=${n}` : ""}`;
      try {
        await image.decode();
      } catch (problem) {
        if (gone || n === TRIES) throw problem;
        await new Promise(resolve => setTimeout(resolve, 700 * n));
        continue;
      }
      if (gone) return;
      const texture = g.texture({ mip });
      g.fill(texture, image, { mip, clear });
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
