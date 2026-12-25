// From kit/heads.json. Painting pixels, except for sheet and cells (atlas pixels).
import type { Point } from "./skin";

export type Box = [x: number, y: number, width: number, height: number];
type Curve = [left: number, middle: number, right: number];
export type Eye = { ellipse: Box; span: Point; upper: Curve; lash: Curve };
// From the smile corner towards the front, in jaw pixels. Upper edge at
// both ends and halfway, gap at each quarter, chin travel from rest.
type Painting = { lips: Point; upper: Curve; gap: [number, number, number, number]; chin: Point };
export type Head = {
  head: Box;
  hairEdge?: number;
  join?: Point; // throat just below the jaw
  warmth?: number;
  shift: Point; // translation per radian to keep the nose on its old arc
  lean?: Point; // compensate for the old shared chest motion
  back?: Point; // the host leaned much less on the return
  eyes: Box;
  lids: Eye[];
  jaw: Box;
  lips: Point;
  seam: Curve;
  talk: Painting; // on "eh"
  closed: Painting; // on "m"
  round: Painting; // on "oo"
  cells: { base: Box; shut: Box; jawMask: Box; talk: Box; closed: Box; round: Box };
  hand?: { at: Box; cell: Box; chin: Point; cuff: Point; sleeve: Box };
};

export const HEADS = {
  table: {
    lead: {
      head: [226.5, 78, 265, 330], shift: [-42, 22], hairEdge: 378, warmth: 1,
      eyes: [451.5, 147, 30.5, 16.5], lids: [
        { ellipse: [463.98, 155.23, 12, 7.5], span: [1, 19], upper: [10, 8.4, 5], lash: [10, 13, 13.3] },
        { ellipse: [476.22, 152.98, 5.25, 4.25], span: [21.5, 27], upper: [6.6, 6.1, 4.7], lash: [8, 8.6, 7.7] },
      ],
      jaw: [409, 179.5, 85, 71.5], lips: [54, 72], seam: [10.5, 11.5, 12.2],
      talk: { lips: [55, 72.5], upper: [12.5, 12.5, 12.5], gap: [1.8, 3, 3.8, 4], chin: [0, 2] },
      closed: { lips: [54, 72], upper: [10.5, 11.5, 12.2], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [55, 72.5], upper: [12.5, 12.5, 12.5], gap: [1.8, 3, 3.8, 4], chin: [0, 2] },
      cells: {
        base: [4, 4, 530, 660], shut: [1739, 670, 61, 33], jawMask: [180, 670, 170, 143],
        talk: [1634, 4, 170, 143], closed: [1810, 4, 170, 143], round: [4, 670, 170, 143],
      },
    },
    maker: {
      head: [1006, 59, 143.5, 165.5], shift: [-55, -25], lean: [-110, -22],
      eyes: [1020, 123, 36.5, 25.5], lids: [
        { ellipse: [1046.75, 140.25, 9, 7.5], span: [20, 33.4], upper: [16, 15.8, 19.5], lash: [17, 19.8, 20.5] },
        { ellipse: [1024, 129.5, 3.5, 6], span: [0.6, 6], upper: [6, 6.6, 7], lash: [9, 10, 10.4] },
      ],
      jaw: [998.5, 155.5, 87.5, 69], lips: [43, 19], seam: [17.7, 14.7, 10.6],
      talk: { lips: [42, 19.5], upper: [18.5, 15.7, 11.8], gap: [1.6, 3.2, 3.7, 1], chin: [-1, 3] },
      closed: { lips: [43, 19], upper: [17.7, 14.7, 10.6], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [42, 19.5], upper: [18.5, 15.7, 11.8], gap: [1.6, 3.2, 3.7, 1], chin: [-1, 3] },
      cells: {
        base: [1006, 4, 287, 331], shut: [1660, 670, 73, 51], jawMask: [899, 670, 175, 138],
        talk: [356, 670, 175, 138], closed: [537, 670, 175, 138], round: [718, 670, 175, 138],
      },
      hand: { at: [930, 150, 231, 231], cell: [540, 4, 460, 460], chin: [1022, 201], cuff: [1038, 272], sleeve: [1000, 240, 120, 80] },
    },
    writer: {
      head: [1109, 114, 164.5, 155.5], shift: [-83, 60], lean: [-72, 55],
      eyes: [1111, 192.5, 23, 16], lids: [
        { ellipse: [1122.28, 200.22, 10.97, 7.32], span: [6.5, 22], upper: [7.5, 7.1, 8.4], lash: [12.5, 10.9, 8.4] },
      ],
      jaw: [1114, 225.5, 69.5, 52.5], lips: [21.5, 10], seam: [9, 11.5, 13],
      talk: { lips: [21.5, 11], upper: [10.6, 12.2, 13.3], gap: [1, 1.8, 2.1, 2.3], chin: [0, 0.5] },
      closed: { lips: [21.5, 10], upper: [9, 11.5, 13], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [21.5, 11], upper: [10.6, 12.2, 13.3], gap: [1, 1.8, 2.1, 2.3], chin: [0, 0.5] },
      cells: {
        base: [1299, 4, 329, 311], shut: [1806, 670, 46, 32], jawMask: [1515, 670, 139, 105],
        talk: [1080, 670, 139, 105], closed: [1225, 670, 139, 105], round: [1370, 670, 139, 105],
      },
    },
  },
  founders: {
    elder: {
      head: [280, 455, 207.5, 201.5], shift: [-4, -52],
      eyes: [438.5, 547.5, 22, 15], lids: [
        { ellipse: [449.47, 554.85, 10.24, 6.92], span: [2, 18.7], upper: [7.6, 5.1, 1.9], lash: [7.5, 8.6, 8.4] },
      ],
      jaw: [384.5, 590, 99.5, 79], lips: [66, 84], seam: [8, 9.3, 10],
      talk: { lips: [65.5, 83], upper: [9.2, 9.6, 9.7], gap: [1.8, 3, 3.6, 3.5], chin: [0, 0.5] },
      closed: { lips: [66, 84], upper: [8, 9.3, 10], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [65.5, 83], upper: [9.2, 9.6, 9.7], gap: [1.8, 3, 3.6, 3.5], chin: [0, 0.5] },
      cells: {
        base: [427, 4, 415, 403], shut: [655, 440, 44, 30], jawMask: [1586, 4, 199, 158],
        talk: [1381, 4, 199, 158], closed: [1381, 4, 199, 158], round: [1381, 4, 199, 158],
      },
      hand: { at: [418.5, 640, 93.5, 88], cell: [1188, 4, 187, 176], chin: [448, 647], cuff: [480, 718], sleeve: [410, 671, 98, 134] },
    },
    guide: {
      head: [514, 528, 208.5, 215], shift: [-40, 6], hairEdge: 590, join: [671, 676], warmth: 1,
      eyes: [684, 591, 29.5, 18], lids: [
        { ellipse: [698.49, 599.81, 14.15, 8.54], span: [3, 22], upper: [12.7, 9, 4.6], lash: [12.6, 13.9, 14.1] },
      ],
      jaw: [651, 630.5, 71.5, 60], lips: [46.5, 60], seam: [10, 10.6, 10.6],
      talk: { lips: [46.5, 60], upper: [10.8, 10.4, 10], gap: [2.1, 2.6, 2.6, 2.4], chin: [0, 1.3] },
      closed: { lips: [46.5, 60], upper: [10, 10.6, 10.6], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [46.5, 60], upper: [10.8, 10.4, 10], gap: [2.1, 2.6, 2.6, 2.4], chin: [0, 1.3] },
      cells: {
        base: [4, 4, 417, 430], shut: [590, 440, 59, 36], jawMask: [351, 440, 143, 120],
        talk: [202, 440, 143, 120], closed: [202, 440, 143, 120], round: [202, 440, 143, 120],
      },
    },
    listener: {
      head: [1085.5, 480, 167, 197], shift: [-34, -12],
      eyes: [1089.5, 568, 42, 19], lids: [
        { ellipse: [1118.06, 577.5, 12.9, 8.6], span: [21.5, 41.5], upper: [7.5, 9, 12.3], lash: [11, 13.4, 12] },
        { ellipse: [1097.64, 576.16, 7.79, 7.79], span: [4.5, 13.5], upper: [6, 6.4, 7.3], lash: [10.6, 11.3, 10] },
      ],
      jaw: [1086, 610, 96, 73.5], lips: [34.5, 13], seam: [10.4, 10.9, 11.4],
      talk: { lips: [36, 13.5], upper: [10.7, 11, 11.6], gap: [1.8, 3.5, 4, 3.5], chin: [-1, 3] },
      closed: { lips: [34.5, 13], upper: [10.4, 10.9, 11.4], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [36, 13.5], upper: [10.7, 11, 11.6], gap: [1.8, 3.5, 4, 3.5], chin: [-1, 3] },
      cells: {
        base: [848, 4, 334, 394], shut: [500, 440, 84, 38], jawMask: [4, 440, 192, 147],
        talk: [1791, 4, 192, 147], closed: [1791, 4, 192, 147], round: [1791, 4, 192, 147],
      },
    },
  },
  business: {
    host: {
      head: [516.5, 114.5, 236, 274.5], shift: [-28, 72], lean: [-205, 178], back: [-590, -350],
      eyes: [665.5, 221.5, 72, 42.5], lids: [
        { ellipse: [683.83, 250.52, 17.82, 12.83], span: [1, 29], upper: [33, 27.8, 25.9], lash: [33.4, 32.4, 26.1] },
        { ellipse: [722.31, 235.2, 14.61, 13.19], span: [47, 67], upper: [18.5, 11.7, 10], lash: [18.5, 17, 13.6] },
      ],
      jaw: [620.5, 277, 140, 107.5], lips: [71, 114], seam: [27.6, 24.7, 16],
      talk: { lips: [73, 113], upper: [28.5, 25, 18.3], gap: [3.3, 5.5, 6.1, 2.5], chin: [0, 5] },
      closed: { lips: [73.7, 114.5], upper: [28.6, 25.6, 17.2], gap: [0, 0, 0, 0], chin: [0, 0.5] },
      round: { lips: [80.4, 118], upper: [28.3, 26.3, 20.5], gap: [0.1, 0.9, 3, 0], chin: [0, 3] },
      cells: {
        base: [604, 4, 472, 549], shut: [1246, 1060, 144, 85], jawMask: [4, 1060, 280, 215],
        talk: [1140, 831, 280, 215], closed: [1426, 831, 280, 215], round: [1712, 831, 280, 215],
      },
    },
    owner: {
      head: [247.5, 196, 297, 410.5], shift: [-44, -105], lean: [-282, -145], hairEdge: 374, join: [466, 418],
      eyes: [494, 306, 44, 23], lids: [
        { ellipse: [511.26, 317.37, 16.58, 10.84], span: [1, 30], upper: [11.8, 9, 7.8], lash: [11.6, 15, 16.3] },
        { ellipse: [530.07, 317.37, 7.33, 9.25], span: [32.5, 40], upper: [12.4, 11.5, 11.8], lash: [16, 17, 16.2] },
      ],
      jaw: [428, 360, 116.5, 105.5], lips: [75, 100], seam: [12, 15.1, 17.5],
      talk: { lips: [75.5, 99], upper: [17, 16.5, 17], gap: [2.2, 4.5, 5.6, 6.5], chin: [-2, 3.5] },
      closed: { lips: [75, 100], upper: [12, 15.1, 17.5], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [75.5, 99], upper: [17, 16.5, 17], gap: [2.2, 4.5, 5.6, 6.5], chin: [-2, 3.5] },
      cells: {
        base: [4, 4, 594, 821], shut: [1455, 1060, 88, 46], jawMask: [1007, 1060, 233, 211],
        talk: [290, 1060, 233, 211], closed: [529, 1060, 233, 211], round: [768, 1060, 233, 211],
      },
    },
    elder: {
      head: [977, 142, 254, 265.5], shift: [-18, 106],
      eyes: [1002.5, 263, 26.5, 25], lids: [
        { ellipse: [1015.5, 275.46, 12.7, 11.97], span: [5, 22], upper: [6.2, 6.7, 9.4], lash: [15.1, 17.1, 15.2] },
      ],
      jaw: [985.5, 313.5, 139, 111.5], lips: [58, 22], seam: [17.3, 20.8, 23.5],
      talk: { lips: [59, 22], upper: [20.5, 21, 23], gap: [5, 9, 9, 3], chin: [-1, 7.5] },
      closed: { lips: [58, 22], upper: [17.3, 20.8, 23.5], gap: [0, 0, 0, 0], chin: [0, 0] },
      round: { lips: [59, 22], upper: [20.5, 21, 23], gap: [5, 9, 9, 3], chin: [-1, 7.5] },
      cells: {
        base: [1082, 4, 508, 531], shut: [1396, 1060, 53, 50], jawMask: [856, 831, 278, 223],
        talk: [4, 831, 278, 223], closed: [288, 831, 278, 223], round: [572, 831, 278, 223],
      },
      hand: { at: [960.5, 330, 210.5, 180], cell: [1596, 4, 419, 360], chin: [1018, 389], cuff: [1015, 487], sleeve: [973, 440, 130, 134] },
    },
  },
} satisfies Record<string, Record<string, Head>>;

export const SHEETS = {
  table: [2048, 817],
  founders: [2048, 591],
  business: [2048, 1279],
} satisfies Record<string, Point>;
