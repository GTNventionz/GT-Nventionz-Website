// The first sketch on the founders' board and the finished app in the next scene
// are the same picture (this very sketch is painted into board.webp), drawn here at a size that stays crisp when it fills the screen.
const W = 1000, H = 1900;

type Look = { page: string; sky: [string, string]; sun: string; hills: [string, string, string, string]; line?: string };

function paint(look: Look, rest: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) return canvas;
  c.fillStyle = look.page;
  c.fillRect(0, 0, W, H);
  c.save();
  c.beginPath();
  c.roundRect(60, 180, W - 120, 790, 60);
  c.clip();
  const sky = c.createLinearGradient(0, 180, 0, 970);
  sky.addColorStop(0, look.sky[0]);
  sky.addColorStop(1, look.sky[1]);
  c.fillStyle = sky;
  c.fillRect(0, 180, W, 800);
  c.fillStyle = look.sun;
  c.beginPath();
  c.arc(705, 424, 113, 0, Math.PI * 2);
  c.fill();
  const hill = (colour: string, points: number[]) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(points[0], 980);
    for (let i = 1; i < points.length; i += 4) c.quadraticCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3]);
    c.lineTo(W, 980);
    c.fill();
  };
  hill(look.hills[0], [40, 230, 660, 330, 520, 430, 640, 640, 760, 800, 860, 990, 980]);
  hill(look.hills[1], [300, 440, 720, 520, 620, 620, 700, 860, 860, 960, 930, 1010, 980]);
  hill(look.hills[2], [-140, 60, 690, 300, 676, 470, 690, 620, 830, 700, 900, 760, 980]);
  hill(look.hills[3], [220, 420, 740, 700, 690, 850, 676, 960, 760, 1100, 860, 1160, 980]);
  c.restore();
  rest(c);
  return canvas;
}

export function drawScreens() {
  const bar = (c: CanvasRenderingContext2D, y: number, h: number, colour: string) => {
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(60, y, W - 120, h, 44);
    c.fill();
  };
  return {
    sketch: paint({ page: "#fde0bb", sky: ["#b4a6d6", "#c3b6dd"], sun: "#ffd012", hills: ["#4d8fd6", "#5a9ade", "#8f9f22", "#7f9420"] }, c => {
      c.strokeStyle = "#d8ae7e";
      c.lineCap = "round";
      c.lineWidth = 20;
      for (const [x, y, w, h, r] of [[70, 1090, 260, 270, 60], [400, 1090, 530, 270, 60], [70, 1480, 860, 150, 60]]) { c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); }
      for (const [x, y, w] of [[480, 1190, 300], [480, 1270, 190], [430, 95, 180]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); }
      c.fillStyle = "#4a4139";
      for (const x of [110, 200, 800, 890]) { c.beginPath(); c.arc(x, 95, 24, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = "#4a4139";
      c.lineWidth = 34;
      c.beginPath();
      c.roundRect(12, 12, W - 24, H - 24, 105);
      c.stroke();
    }),
    app: paint({ page: "#f1f2f8", sky: ["#4f94ec", "#b9d6f3"], sun: "#ffcf1f", hills: ["#d9e8d6", "#b4d6bd", "#a9ab17", "#4f9a14"] }, c => {
      bar(c, 1035, 225, "#3f70ea");
      bar(c, 1310, 225, "#f8c40f");
      bar(c, 1585, 225, "#72d4be");
    }),
  };
}
