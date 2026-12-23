// Where every painting stands. Units are the original paintings' 1672 x 941,
// measured from the middle; the scenes themselves reach further out.
import type { Point } from "./skin";
import type { CastName } from "./cast";

export const WIDE = [2229.33, 1254.67] as const; // a whole scene, in units
export const PHONE_WIDTH = 660; // phones load only this much of it, around `phone.x`

type Spot = { at: Point; box: Point }; // the middle, and width and height; a negative width mirrors it
export type Layer = Spot & {
  picture: string;
  cast?: CastName; // the figures in it move
  d: number;
  shadow?: Spot; // a soft one on the ground beneath
  corner?: { cell: [number, number, number, number]; box: Point }; // hangs from the window's top right corner: that part of the picture
  slide?: boolean; // makes room for the words as you come through the glass
  glow?: boolean; // a hologram: it breathes and floats
  // Phones show the whole figure further off. `full` is a second painting that
  // holds the first one at this scale and offset.
  phone?: Spot & { picture?: string; shadow?: Spot; full?: Full };
};
export type Full = { size: Point; scale: number; offset: Point };
export type View = { x: number; y: number; zoom: number };
export type Scene = {
  name: string;
  focus: Point; // walking forward heads here
  sun: Point;
  view: View;
  phone: View & { crop: number };
  dusk: number; // how far the place dims behind the words, 0..1
  path: Point[]; // the golden light runs along it to the sun
  layers: Layer[];
};

// From the bulb painting's own 1254 space into units, and from a scene's
// preview (900 x 506 of the whole wide painting).
export const fromArt = (x: number, y: number): Point => [(x + 293) / 1.1005 - 836, y / 1.1005 - 470.5];
const wide = (points: Point[]): Point[] => points.map(([x, y]) => [(x / 900 - .5) * WIDE[0], (y / 506 - .5) * WIDE[1]]);

export const FOUNDERS_FULL: Full = { size: [1536, 1024], scale: 952 / 1536, offset: [292, 40] };
export const BUSINESS_FULL: Full = { size: [1024, 1536], scale: 1229 / 1536, offset: [-102, 20] };
// Where a picture in the first painting's frame falls when the whole one stands at `spot`.
const within = (spot: Spot, full: Full): Spot => {
  const unit = spot.box[0] / full.size[0];
  return {
    at: [spot.at[0] + (full.offset[0] + 768 * full.scale - full.size[0] / 2) * unit, spot.at[1] + (full.offset[1] + 512 * full.scale - full.size[1] / 2) * unit],
    box: [1536 * full.scale * unit, 1024 * full.scale * unit],
  };
};
const team: Spot = { at: [322, 40], box: [690, 460] };

export const SCENES: Scene[] = [
  { name: "plaza", focus: [60, -150], sun: [166, -306], view: { x: -40, y: 0, zoom: 1 }, phone: { x: 0, y: 0, zoom: 1, crop: -360.3 }, dusk: 1,
    path: ([[520, 325], [580, 315], [607, 300], [600, 283], [570, 262], [556, 245], [568, 232], [610, 227], [648, 218], [655, 205], [630, 197], [590, 193], [565, 186], [562, 175], [590, 165], [640, 155], [690, 145], [700, 137], [675, 128], [660, 118], [658, 108]] as Point[]).map(([x, y]) => [x * 1.52 - 836, y * 1.52 - 470.5]),
    layers: [
      { picture: "holo", at: fromArt(651.6, 620.3), box: [309, 216], d: .78, glow: true, slide: true, phone: { at: [30, 28], box: [200, 140] } },
      { picture: "table", cast: "table", at: fromArt(630.5, 874.7), box: [920, 613], d: .93, slide: true, shadow: { at: [3, 576], box: [820, 120] },
        phone: { at: [-10, 190], box: [560, 373], shadow: { at: [-10, 345], box: [490, 80] } } },
    ] },
  { name: "terrace", focus: [-60, -120], sun: [160, -255], view: { x: 0, y: 0, zoom: 1 }, phone: { x: 330, y: 0, zoom: 1, crop: .3 }, dusk: 1,
    path: wide([[480, 256], [520, 247], [545, 238], [550, 228], [541, 222], [514, 214], [474, 206], [453, 200], [460, 195], [490, 187], [524, 182], [545, 175], [539, 171], [516, 164]]),
    layers: [
      { picture: "board", at: [318, 152], box: [930, 620], d: .86, phone: within(team, FOUNDERS_FULL) },
      { picture: "founders", cast: "founders", at: [318, 152], box: [930, 620], d: .95, phone: { ...team, picture: "founders-full", full: FOUNDERS_FULL, shadow: { at: [318, 236], box: [470, 74] } } },
    ] },
  { name: "shops", focus: [-150, -200], sun: [-180, -243], view: { x: 110, y: 0, zoom: 1 }, phone: { x: -330, y: 0, zoom: 1, crop: -660.3 }, dusk: .78,
    path: wide([[289, 259], [300, 253], [319, 246], [340, 241], [360, 235], [362, 232], [340, 226], [310, 217], [298, 208], [310, 199], [345, 192], [385, 188], [412, 181], [415, 174], [400, 168], [378, 158]]),
    layers: [
      { picture: "business", cast: "business", at: [-245, 130], box: [1000, 667], d: .95, phone: { at: [-330, 40], box: [380, 570], picture: "business-full", full: BUSINESS_FULL, shadow: { at: [-332, 296], box: [370, 62] } } },
      { picture: "vine", at: [0, 0], box: [0, 0], d: 1.1, corner: { cell: [1, 0, -1, 1], box: [410, 312] } },
    ] },
  { name: "summit", focus: [203, -104], sun: [203, -104], view: { x: 110, y: 0, zoom: 1 }, phone: { x: 110, y: 0, zoom: 1, crop: -220 }, dusk: .9,
    path: wide([[361, 503], [391, 487], [414, 471], [418, 460], [415, 445], [425, 429], [449, 416], [484, 405], [510, 393], [518, 384], [512, 377], [489, 366], [454, 352], [438, 341], [439, 334], [454, 326], [489, 318], [527, 309], [545, 300], [548, 295], [520, 285], [480, 272], [478, 262], [510, 253], [545, 246], [550, 240], [535, 228], [532, 212]]),
    layers: [
      { picture: "creators", cast: "creators", at: [485, 215], box: [-530, 795], d: .85, phone: { at: [92, 196], box: [350, 525], shadow: { at: [92, 440], box: [300, 48] } } },
    ] },
];

// The two groups on the plaza's balconies are the people you meet later on,
// smaller. They are drawn into one picture that covers `box` (x, y, width and
// height), with the railings over them, and that picture is laid on the plaza.
// `floor` is where the balcony's edge hides the rest of them.
// Each keeps its own time, so nobody moves in step with their later self.
export const CREW: { box: [number, number, number, number]; rail: string; groups: (Spot & { cast: CastName; picture: string; floor: number; later: number; strength: number })[] } = {
  box: [-436, -190.5, 920, 216],
  rail: "plaza-rail",
  groups: [
    { cast: "founders", picture: "founders-small", at: [-262, -98], box: [390, 260], floor: 13, later: 5, strength: 2.6 },
    { cast: "business", picture: "business-small", at: [283, -82], box: [330, 220], floor: -33, later: 2, strength: 2 },
  ],
};

// The first sketch on the founders' board, and the phone in the next scene:
// four corners each, in the pixels of their own 1536 x 1024 pictures.
export const SKETCH: Point[] = [[497.7, 254.9], [662.7, 265.5], [662.7, 565.3], [496.5, 560.2]];
export const PHONE: Point[] = [[838.8, 316], [922, 319.3], [911.3, 494.8], [828.8, 491.8]];

// The inside edge of the glass, traced from the bulb painting (1254 space).
export const GLASS_EDGE: Point[] = [[440, 65], [540, 59], [620, 59], [720, 67], [820, 82], [925, 102], [990, 127], [1040, 165], [1070, 195], [1087, 235], [1094, 280], [1095, 350], [1094, 390], [1086, 440], [1064, 495], [1011, 585], [961, 670], [924, 740], [901, 805], [886, 838], [864, 890], [854, 915], [838, 924], [623, 925], [410, 924], [392, 915], [382, 890], [360, 838], [345, 805], [322, 740], [285, 670], [235, 585], [182, 495], [160, 440], [152, 390], [150, 350], [150, 305], [154, 260], [165, 220], [180, 180], [200, 157], [227, 137], [270, 115], [330, 92]];
