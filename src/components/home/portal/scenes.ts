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
      [-173.35, 79.29, .36, 19.45], [-180.81, 76.36, .37, 19.33], [-185.14, 69.15, .38, 19.14], [-183.51, 63.6, .39, 19],
      [-168.05, 54.11, .38, 18.7], [-117.72, 39.09, .35, 18.25], [-63.83, 28.17, .25, 17.92], [34.57, 10.73, .22, 17.39],
      [76.16, -6.08, .24, 16.88], [85.26, -15.07, .24, 16.6], [87.05, -22.94, .25, 16.38], [82.28, -32.34, .23, 16.12],
      [73.84, -38.05, .21, 15.93], [32.68, -56.33, .18, 15.38], [9, -70.5, .18, 14.94], [6.48, -78.15, .18, 14.73],
      [12.54, -89.61, .18, 14.4], [23.37, -96.11, .18, 14.19], [36.8, -102.67, .17, 13.97], [106.71, -121.6, .16, 13.42],
      [149.35, -136.4, .2, 12.96], [156.04, -144.88, .2, 12.72], [153, -152.63, .19, 12.52], [124.18, -162.51, .15, 12.2],
      [40.85, -179.19, .13, 11.7], [16.66, -186.2, .14, 11.47], [9.5, -194.05, .13, 11.25], [11.29, -199.35, .13, 11.11],
      [32.44, -208.02, .11, 10.83], [137.71, -229.65, .13, 10.18], [169.58, -236.07, .13, 9.99], [217.04, -250.87, .13, 9.56],
      [222.15, -255.91, .13, 9.39], [220.7, -260.42, .13, 9.26], [175.02, -273.09, .1, 8.88], [165.34, -275.59, .09, 8.8],
      [161.21, -281.4, .08, 8.63], [161.96, -288.84, .07, 8.41], [166, -306, .05, 7.89],
    ],
    layers: [
      { picture: "holo", at: fromArt(651.6, 620.3), box: [309, 216], d: .78, glow: true, slide: true, phone: { at: [30, 28], box: [200, 140] } },
      { picture: "table", cast: "table", at: fromArt(630.5, 874.7), box: [920, 613], d: .93, slide: true, shadow: { at: [3, 576], box: [820, 120] },
        phone: { at: [-10, 190], box: [560, 373], shadow: { at: [-10, 345], box: [490, 80] } } },
    ] },
  { name: "terrace", focus: [-60, -120], sun: [160, -255], view: { x: 0, y: 0, zoom: 1 }, phone: { x: 330, y: 0, zoom: 1, crop: .3 }, dusk: 1,
    path: [
      [75.46, 16.48, .44, 16.66], [84.84, 13.16, .42, 16.55], [98.34, 6.66, .4, 16.32], [136.09, -6.59, .39, 15.85],
      [239.15, -44.93, .34, 14.49], [247.35, -58.19, .32, 14.05], [239.44, -68.83, .31, 13.7], [223.29, -76.1, .31, 13.43],
      [199.61, -84.15, .3, 13.14], [94.35, -105.77, .24, 12.38], [30.68, -118.86, .24, 11.92], [11.94, -127.2, .22, 11.61],
      [9.96, -132.58, .21, 11.44], [14.64, -139.51, .2, 11.23], [41.13, -147.91, .17, 10.91], [119.65, -163.19, .16, 10.37],
      [176.21, -173.27, .17, 10.02], [226.81, -187.19, .17, 9.53], [236.43, -194.86, .16, 9.26], [232.66, -201.07, .15, 9.05],
      [206.37, -209.08, .13, 8.76], [165.34, -220.09, .11, 8.38], [161.27, -222.77, .09, 8.28], [161.77, -225.09, .09, 8.2],
      [168.58, -228.02, .09, 8.1], [175.9, -229.77, .09, 8.04], [160, -255, .05, 7.16],
    ],
    layers: [
      { picture: "board", at: [318, 152], box: [930, 620], d: .86, phone: within(team, FOUNDERS_FULL) },
      { picture: "founders", cast: "founders", at: [318, 152], box: [930, 620], d: .95, phone: { ...team, picture: "founders-full", full: FOUNDERS_FULL, shadow: { at: [318, 236], box: [470, 74] } } },
    ] },
  { name: "shops", focus: [-150, -200], sun: [-180, -243], view: { x: 110, y: 0, zoom: 1 }, phone: { x: -330, y: 0, zoom: 1, crop: -660.3 }, dusk: .78,
    path: [
      [-398.67, 11.1, .31, 16.25], [-376.01, .52, .29, 15.87], [-321.33, -16.96, .25, 15.27], [-238.56, -36.31, .26, 14.58],
      [-224.78, -43.04, .25, 14.33], [-220.17, -49.91, .25, 14.11], [-222.95, -57.83, .23, 13.87], [-229.73, -61.99, .22, 13.71],
      [-275.9, -73.24, .19, 13.29], [-341.88, -87.24, .16, 12.81], [-365.7, -95.68, .15, 12.49], [-372.02, -104.58, .14, 12.2],
      [-370.44, -110.09, .14, 12.03], [-364.3, -115.43, .13, 11.85], [-326.55, -128.98, .12, 11.35], [-192.13, -157.86, .13, 10.34],
      [-130.91, -170.29, .14, 9.89], [-114.04, -175.2, .14, 9.72], [-104.4, -177.83, .15, 9.63], [-87.79, -188.7, .15, 9.26],
      [-92.88, -196.95, .14, 8.97], [-99.89, -199.62, .13, 8.87], [-133.29, -209.9, .11, 8.52], [-155.1, -215.34, .09, 8.33],
      [-164.6, -218.4, .09, 8.22], [-180, -243, .05, 7.36],
    ],
    layers: [
      { picture: "business", cast: "business", at: [-245, 130], box: [1000, 667], d: .95, phone: { at: [-330, 40], box: [380, 570], picture: "business-full", full: BUSINESS_FULL, shadow: { at: [-332, 296], box: [370, 62] } } },
      { picture: "vine", at: [0, 0], box: [0, 0], d: 1.1, corner: { cell: [1, 0, -1, 1], box: [410, 312] } },
    ] },
  { name: "summit", focus: [203, -104], sun: [203, -104], view: { x: 110, y: 0, zoom: 1 }, phone: { x: 110, y: 0, zoom: 1, crop: -220 }, dusk: .9,
    path: [
      [-222.6, 647.73, .95, 61.1], [-220.74, 643.65, .95, 60.8], [-224, 635.01, .95, 60.11], [-227.73, 628.23, .95, 59.64],
      [-219.44, 618.7, .95, 58.94], [-198.71, 609.96, .93, 58.21], [-123.28, 570.74, .85, 55.32], [-90.87, 543.42, .79, 53.26],
      [-78.26, 516.5, .72, 51.26], [-85.11, 482.09, .62, 48.68], [-82.68, 469.64, .59, 47.76], [-65.4, 445.12, .53, 45.92],
      [-23.75, 417.86, .46, 43.86], [126.93, 364.3, .33, 39.84], [153.66, 350.6, .31, 38.8], [164.76, 340.37, .29, 38.02],
      [169.3, 328.43, .28, 37.15], [163.95, 314.26, .27, 36.11], [152.93, 303.89, .26, 35.33], [122.19, 287.19, .26, 34.07],
      [8.99, 247.55, .26, 31.1], [-24.99, 231.92, .27, 29.9], [-32.92, 225.47, .29, 29.39], [-37.27, 215.91, .29, 28.71],
      [-35.43, 208.06, .29, 28.16], [-30.26, 202.12, .28, 27.73], [-3.41, 188.41, .25, 26.67], [56.9, 171.91, .24, 25.43],
      [71.63, 168.99, .24, 25.2], [164.48, 148.93, .21, 23.7], [230.24, 125.35, .24, 21.88], [237.36, 114.34, .23, 21.09],
      [230.75, 102.91, .22, 20.29], [202.63, 91.98, .19, 19.43], [68.44, 61.5, .12, 17.07], [62.23, 52.51, .11, 16.45],
      [64.13, 47.08, .11, 16.1], [70.63, 42.23, .1, 15.73], [89.69, 35.86, .1, 15.18], [138.25, 24.2, .09, 14.32],
      [187.23, 14.13, .1, 13.57], [239.98, -1.23, .11, 12.41], [246.48, -8.77, .1, 11.86], [242.28, -14.93, .09, 11.41],
      [228.14, -20.19, .07, 11], [157.08, -34.54, .04, 9.91], [153.35, -40.42, .03, 9.49], [161.01, -46.41, .03, 9.04],
      [168.21, -48.52, .03, 8.88],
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
