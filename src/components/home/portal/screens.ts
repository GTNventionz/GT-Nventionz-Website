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

// The app's next two pages: a loaf that is in stock, and the same loaf kept for
// you. The green tick is drawn on the second one as it appears (shaders.ts).
function pages() {
  const page = (rest: (c: CanvasRenderingContext2D, say: (words: string, y: number, size: number, colour: string, x?: number) => void) => void) => {
    const canvas = document.createElement("canvas");
    canvas.width = W / 2;
    canvas.height = H / 2;
    const c = canvas.getContext("2d");
    if (!c) return canvas;
    c.scale(.5, .5);
    c.fillStyle = "#f1f2f8";
    c.fillRect(0, 0, W, H);
    c.textAlign = "center";
    c.textBaseline = "middle";
    const family = getComputedStyle(document.body).fontFamily || "sans-serif";
    rest(c, (words, y, size, colour, x = W / 2) => {
      c.fillStyle = colour;
      c.font = `700 ${size}px ${family}`;
      c.fillText(words, x, y, W - 120);
    });
    return canvas;
  };
  const block = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string, round = 44) => {
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(x, y, w, h, round);
    c.fill();
  };
  const loaf = (c: CanvasRenderingContext2D) => {
    const crust = c.createLinearGradient(0, 330, 0, 680);
    crust.addColorStop(0, "#e9a24b");
    crust.addColorStop(1, "#b7651f");
    c.fillStyle = "#e8c99a";
    c.beginPath();
    c.ellipse(500, 672, 330, 34, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = crust;
    c.beginPath();
    c.moveTo(190, 610);
    c.bezierCurveTo(170, 420, 320, 330, 500, 330);
    c.bezierCurveTo(680, 330, 830, 420, 810, 610);
    c.quadraticCurveTo(800, 675, 720, 675);
    c.lineTo(280, 675);
    c.quadraticCurveTo(200, 675, 190, 610);
    c.fill();
    c.strokeStyle = "#ffe3b0";
    c.lineWidth = 34;
    c.lineCap = "round";
    for (const x of [340, 490, 640]) { c.beginPath(); c.moveTo(x - 36, 520); c.quadraticCurveTo(x - 10, 440, x + 52, 396); c.stroke(); }
  };
  return {
    stock: page((c, say) => {
      block(c, 60, 180, W - 120, 610, "#fdeccb", 60);
      loaf(c);
      block(c, 128, 875, 76, 76, "#2a9d4a", 38);
      say("In stock", 917, 158, "#1c2333", 560);
      block(c, 60, 1035, W - 120, 225, "#3f70ea");
      say("Reserve", 1152, 128, "#ffffff");
      for (const y of [1330, 1430]) block(c, 60, y, W - (y > 1400 ? 380 : 120), 52, "#d5d9e6", 26);
    }),
    reserved: page((c, say) => {
      say("Reserved", 1115, 176, "#1c2333");
      block(c, 230, 1265, W - 460, 52, "#d5d9e6", 26);
      block(c, 330, 1365, W - 660, 52, "#d5d9e6", 26);
    }),
  };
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
    ...pages(),
    app: paint({ page: "#f1f2f8", sky: ["#4f94ec", "#b9d6f3"], sun: "#ffcf1f", hills: ["#d9e8d6", "#b4d6bd", "#a9ab17", "#4f9a14"] }, c => {
      bar(c, 1035, 225, "#3f70ea");
      bar(c, 1310, 225, "#f8c40f");
      bar(c, 1585, 225, "#72d4be");
    }),
  };
}
