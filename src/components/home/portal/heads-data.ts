// Measured from the repainted heads by the build script. Everything is in the group painting's own
// pixels, except the cells, which are parts of the head sheet, 0 to 1.
import type { Point } from "./skin";

type Box = readonly [x: number, y: number, width: number, height: number];
export type Head = {
  at: Box; // where the head goes on the painting, and its picture on the sheet
  cell: Box;
  rim: readonly [left: number, right: number]; // how softly it blends in at the sides
  lips: Box; // the part that changes when they speak
  closed: Box;
  open: Box;
  eyes: Box; // and when they blink
  shut: Box;
  bite: readonly [back: Point, front: Point]; // the edge of the upper teeth
  gape: number; // how far the painted mouth is open below it
  peak: number; // how far along the bite it is fully open
  chin: number; // how far below it the chin ends
  swing: Point; // how far that chin has moved from where it rests
  thin?: number; // how much thinner the lower lip is at rest
};

export const HEADS = {
  table: {
    lead: {
      at: [350, 56, 170, 200], cell: [.00391, .00729, .33268, .7286], rim: [.08, .08],
      lips: [452.07, 176.18, 41.8, 67.58], closed: [.00391, .74681, .08219, .2459], open: [.09198, .74681, .08219, .2459],
      eyes: [452.42, 144.83, 32.05, 20.9], shut: [.18004, .74681, .06262, .0765],
      bite: [[466.81, 195.59], [480.25, 193.36]], gape: 7.32, peak: .85, chin: 31.4, swing: [-3.83, 5.23],
    },
    maker: {
      at: [980, 46, 160, 200], cell: [.34247, .00729, .31311, .7286], rim: [.08, .08],
      lips: [1010.16, 152.56, 39.34, 42.62], closed: [.24853, .74681, .0773, .15483], open: [.3317, .74681, .0773, .15483],
      eyes: [1010.82, 126.33, 43.93, 20.98], shut: [.41487, .74681, .08611, .0765],
      bite: [[1036.82, 175.48], [1019.41, 170.16]], gape: 5.9, peak: .5, chin: 19, swing: [.98, .33],
    },
    writer: {
      at: [1084, 100, 170, 195], cell: [.66145, .00729, .33268, .71038], rim: [.08, .08],
      lips: [1113.96, 224.71, 36.23, 56.43], closed: [.50685, .74681, .07045, .20583], open: [.58317, .74681, .07045, .20583],
      eyes: [1110.48, 187.09, 29.26, 20.9], shut: [.65949, .74681, .05773, .0765],
      bite: [[1135.42, 239.76], [1123.82, 239.1]], gape: 5.57, peak: .7, chin: 27.9, swing: [1.39, 4.18],
    },
  },
  founders: {
    elder: {
      at: [346, 446, 165, 205], cell: [.0037, .00675, .30499, .6914], rim: [.08, .08],
      lips: [442.02, 588.35, 33.14, 59.51], closed: [.0037, .74199, .061, .20067], open: [.07024, .74199, .061, .20067],
      eyes: [442.02, 538.31, 28.4, 20.29], shut: [.13678, .74199, .05268, .06914],
      bite: [[450.44, 603.43], [466.03, 601.7]], gape: 9.13, peak: .85, chin: 32.1, swing: [-5.41, 6.09],
    },
    guide: {
      at: [558, 512, 180, 195], cell: [.31423, .00675, .33272, .65767], rim: [.08, .08],
      lips: [682.67, 627.45, 36.89, 70.08], closed: [.19501, .74199, .06839, .23609], open: [.26895, .74199, .06839, .23609],
      eyes: [687.1, 588.35, 31.72, 22.13], shut: [.34288, .74199, .05823, .0742],
      bite: [[696.76, 646.45], [710.67, 642.87]], gape: 9.96, peak: .8, chin: 33.9, swing: [-3.69, 6.27],
    },
    listener: {
      at: [1074, 466, 185, 215], cell: [.6525, .00675, .34196, .72513], rim: [.08, .08],
      lips: [1090.68, 605.51, 39.43, 74.3], closed: [.40665, .74199, .07301, .25126], open: [.48521, .74199, .07301, .25126],
      eyes: [1089.92, 564.57, 43.98, 23.5], shut: [.56377, .74199, .08133, .07926],
      bite: [[1118.28, 624.99], [1099.21, 624.24]], gape: 9.86, peak: .7, chin: 39.8, swing: [1.9, 6.44],
    },
  },
  business: {
    owner: {
      at: [326, 186, 215, 255], cell: [.00306, .00587, .28025, .63636], rim: [.1, .015],
      lips: [494.3, 360.47, 45.82, 78.42], closed: [.00306, .73754, .05972, .19501], open: [.06738, .73754, .05972, .19501],
      eyes: [497.82, 299.67, 42.3, 28.2], shut: [.1317, .73754, .05513, .07038],
      bite: [[503.68, 377.83], [527.34, 378.71]], gape: 8.37, peak: .8, chin: 39.7, swing: [-3.08, 5.29],
    },
    host: {
      at: [506, 98, 265, 285], cell: [.2879, .00587, .34456, .71114], rim: [.08, .08],
      lips: [680.86, 277.74, 67.34, 103.18], closed: [.19142, .73754, .08729, .2566], open: [.28331, .73754, .08729, .2566],
      eyes: [664.57, 216.92, 72.77, 42.36], shut: [.37519, .73754, .09495, .10557],
      bite: [[695.19, 308.48], [730.87, 299.79]], gape: 11.4, peak: .55, chin: 54.3, swing: [-.54, 3.8], thin: .2,
    },
    elder: {
      at: [960, 126, 275, 290], cell: [.63706, .00587, .35835, .72287], rim: [.08, .08],
      lips: [993.81, 313.09, 56.35, 71], closed: [.47473, .73754, .07351, .17742], open: [.55283, .73754, .07351, .17742],
      eyes: [988.18, 257.86, 60.86, 40.57], shut: [.63093, .73754, .07887, .10117],
      bite: [[1040.13, 336.7], [1007.34, 339.01]], gape: 10.71, peak: .75, chin: 32.7, swing: [2.25, 5.07], thin: .35,
    },
  },
} satisfies Record<string, Record<string, Head>>;
