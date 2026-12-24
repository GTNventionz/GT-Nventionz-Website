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
export type PathPoint = [x: number, y: number, depth: number, halfWidth: number];
export type Scene = {
  name: string;
  focus: Point; // walking forward heads here
  sun: Point;
  view: View;
  phone: View & { crop: number };
  dusk: number; // how far the place dims behind the words, 0..1
  path: PathPoint[]; // the golden light runs along it to the sun
  layers: Layer[];
};

// From the bulb painting's own 1254 space into units.
export const fromArt = (x: number, y: number): Point => [(x + 293) / 1.1005 - 836, y / 1.1005 - 470.5];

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
    path: [
      [-173.35, 79.29, .36, 19.44], [-182.73, 71.48, .38, 19.19], [-178.73, 60.54, .39, 18.88], [-129.85, 42.23, .36, 18.31],
      [-46.54, 25.54, .24, 17.81], [62.9, .91, .22, 17.12], [85.59, -20.34, .25, 16.44], [75.77, -36.52, .22, 16],
      [53.4, -47.46, .18, 15.62], [9.9, -71.02, .18, 14.94], [9.9, -85.21, .18, 14.5], [32.15, -101.02, .17, 14.06],
      [77.71, -114.02, .15, 13.62], [152.46, -140.52, .21, 12.88], [150.02, -153.46, .18, 12.44], [133.83, -159.9, .15, 12.25],
      [11.59, -191.77, .13, 11.31], [14.02, -200.52, .12, 11.06], [219.46, -251.84, .13, 9.5], [220.59, -260.34, .13, 9.25],
      [196.9, -267.96, .12, 9.06], [194.46, -268.52, .12, 3.12], [161.9, -279.02, .09, 3.12], [161.96, -288.84, .07, 3.12],
      [166, -306, .05, 2],
    ],
    layers: [
      { picture: "holo", at: fromArt(651.6, 620.3), box: [309, 216], d: .78, glow: true, slide: true, phone: { at: [30, 28], box: [200, 140] } },
      { picture: "table", cast: "table", at: fromArt(630.5, 874.7), box: [920, 613], d: .93, slide: true, shadow: { at: [3, 576], box: [820, 120] },
        phone: { at: [-10, 190], box: [560, 373], shadow: { at: [-10, 345], box: [490, 80] } } },
    ] },
  { name: "terrace", focus: [-60, -120], sun: [160, -255], view: { x: 0, y: 0, zoom: 1 }, phone: { x: 330, y: 0, zoom: 1, crop: .3 }, dusk: 1,
    path: [
      [75.46, 16.48, .44, 6.06], [91.52, 9.73, .41, 5.81], [157.46, -13.59, .38, 5], [209.52, -31.27, .36, 15],
      [245.52, -55.52, .33, 14.12], [227.84, -74.09, .31, 13.5], [74.65, -109.27, .24, 12.25], [13.15, -127.9, .22, 11.62],
      [13.52, -137.02, .2, 11.31], [43.59, -148.46, .17, 10.87], [233.4, -190.77, .17, 9.38], [234.52, -199.4, .16, 9.12],
      [206.4, -209.21, .13, 8.75], [203.96, -209.84, .13, 3.12], [161.27, -222.77, .09, 3.12], [168.58, -228.02, .09, 3.12],
      [175.9, -229.77, .09, 3.12], [160, -255, .05, 2],
    ],
    layers: [
      { picture: "board", at: [318, 152], box: [930, 620], d: .86, phone: within(team, FOUNDERS_FULL) },
      { picture: "founders", cast: "founders", at: [318, 152], box: [930, 620], d: .95, phone: { ...team, picture: "founders-full", full: FOUNDERS_FULL, shadow: { at: [318, 236], box: [470, 74] } } },
    ] },
  { name: "shops", focus: [-150, -200], sun: [-180, -243], view: { x: 110, y: 0, zoom: 1 }, phone: { x: -330, y: 0, zoom: 1, crop: -660.3 }, dusk: .78,
    path: [
      [-398.67, 11.1, .31, 16.25], [-359.66, -5.71, .27, 15.69], [-223.91, -45.59, .25, 14.25], [-224.1, -57.02, .23, 13.87],
      [-337.1, -85.9, .16, 12.88], [-369.73, -102.21, .15, 12.31], [-365.73, -113.15, .13, 11.88], [-89.35, -186.59, .15, 9.31],
      [-89.29, -193.52, .15, 9.06], [-118.85, -205.9, .11, 8.69], [-121.29, -206.4, .11, 3.12], [-162.23, -217.52, .09, 3.12],
      [-164.6, -218.4, .09, 3.12], [-180, -243, .05, 2],
    ],
    layers: [
      { picture: "business", cast: "business", at: [-245, 130], box: [1000, 667], d: .95, phone: { at: [-330, 40], box: [380, 570], picture: "business-full", full: BUSINESS_FULL, shadow: { at: [-332, 296], box: [370, 62] } } },
      { picture: "vine", at: [0, 0], box: [0, 0], d: 1.1, corner: { cell: [1, 0, -1, 1], box: [410, 312] } },
    ] },
  { name: "summit", focus: [203, -104], sun: [203, -104], view: { x: 110, y: 0, zoom: 1 }, phone: { x: 110, y: 0, zoom: 1, crop: -220 }, dusk: .9,
    path: [
      [-222.6, 647.73, .95, 61.12], [-219.73, 641.29, .95, 60.62], [-226.35, 625.79, .95, 59.44], [-134.04, 577.1, .87, 55.81],
      [-81.66, 528.54, .75, 52.19], [-82.1, 469.85, .59, 47.75], [-43.54, 428.54, .49, 44.69], [155.46, 348.91, .3, 38.69],
      [167.84, 323.48, .28, 36.75], [135.77, 293.66, .26, 34.56], [-30.6, 226.85, .28, 29.56], [-32.91, 206.54, .29, 28],
      [18.15, 181.91, .24, 26.19], [147.46, 153.16, .21, 24], [231.52, 123.04, .24, 21.75], [231.96, 105.35, .22, 20.44],
      [102.27, 71.41, .13, 17.88], [65.65, 57.16, .12, 16.81], [68.96, 44.23, .1, 15.81], [243.9, -4.4, .11, 12.19],
      [244.02, -13.21, .1, 11.5], [155.08, -36.02, .04, 9.81], [153.59, -37.96, .04, 3.12], [156.52, -44.15, .03, 3.12],
      [168.21, -48.52, .03, 3.12], [203, -104, .01, 2],
    ],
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
