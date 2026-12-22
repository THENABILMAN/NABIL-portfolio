/**
 * The network the backbone's roots turn into: a tree of chrome wires carrying on from each root at its width and
 * heading, splitting in two at each joint, spreading through the Learning section and fading out above Skills.
 * It is drawn once (again on resize), a tile at a time, and each tile becomes a plain image, so the browser
 * paints it with the page instead of keeping a canvas layer the height of the page.
 */

export interface Seed {
  /** Start of a tree, relative to the top of the network, and the heading it leaves in. */
  x: number;
  y: number;
  angle: number;
}

type Wire = [x0: number, y0: number, mx: number, my: number, x1: number, y1: number, width: number];
type Bead = [x: number, y: number, r: number, red: boolean];

export const TILE = 1600;

/** Joints in each tree, and how much shorter each wire is than the one before it. */
const DEPTH = 4;
const SHRINK = 0.82;

export function drawNetwork(tiles: HTMLImageElement[], width: number, height: number, seeds: Seed[], unit: number) {
  let state = 3;
  const rnd = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const wires: Wire[] = [];
  const beads: Bead[] = [];

  // Long enough that the deepest wires end just short of the bottom, where the fade has taken them.
  let reach = 0;
  for (let d = 0; d <= DEPTH; d++) reach += SHRINK ** d;
  const first = Math.max(160 * unit, (height * 0.92) / reach);

  const grow = (x: number, y: number, angle: number, length: number, w: number, depth: number) => {
    const x1 = x + Math.cos(angle) * length;
    const y1 = y + Math.sin(angle) * length;
    // A gentle bow, always to the same side of the wire, so the curves read as one family.
    const bow = length * 0.12 * (rnd() < 0.5 ? -1 : 1);
    wires.push([x, y, (x + x1) / 2 - Math.sin(angle) * bow, (y + y1) / 2 + Math.cos(angle) * bow, x1, y1, w]);
    if (depth >= DEPTH) return;
    beads.push([x1, y1, Math.max(2, w * 1.1), rnd() < 0.12]);
    for (const side of [-1, 1]) {
      // Each joint splits in two, spreading sideways but pulled back toward straight down.
      const turn = side * (0.32 + rnd() * 0.22) + (Math.PI / 2 - angle) * 0.35;
      grow(x1, y1, angle + turn, length * SHRINK * (0.9 + rnd() * 0.2), Math.max(0.8, w * 0.7), depth + 1);
    }
  };
  for (const s of seeds) grow(s.x, s.y, s.angle, first, 4.2, 0);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  tiles.forEach((image, t) => {
    const top = t * TILE;
    canvas.height = Math.min(TILE, height - top);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, -top);
    ctx.clearRect(0, top, width, TILE);
    const inside = (a: number, b: number) => Math.max(a, b) > top - 20 && Math.min(a, b) < top + TILE + 20;

    ctx.lineCap = "round";
    for (const [x0, y0, mx, my, x1, y1, w] of wires) {
      if (!inside(y0, y1)) continue;
      const path = (o: number) => {
        ctx.beginPath();
        ctx.moveTo(x0 + o, y0 + o);
        ctx.quadraticCurveTo(mx + o, my + o, x1 + o, y1 + o);
        ctx.stroke();
      };
      if (w > 1.2) {
        // Thick wires are small chrome tubes, like the roots they grow from: dark edge, grey body, white streak.
        ctx.strokeStyle = "#2a2c31";
        ctx.lineWidth = w;
        path(0);
        ctx.strokeStyle = "#9da2aa";
        ctx.lineWidth = w * 0.62;
        path(0);
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = w * 0.22;
        path(-w * 0.14);
      } else {
        ctx.strokeStyle = `rgba(16,17,20,${(0.14 + w * 0.12).toFixed(3)})`;
        ctx.lineWidth = w;
        path(0);
      }
    }

    for (const [x, y, r, red] of beads) {
      if (!inside(y - r * 6, y + r * 6)) continue;
      if (red) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
        glow.addColorStop(0, "rgba(226,0,47,0.35)");
        glow.addColorStop(1, "rgba(226,0,47,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
      }
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.45, red ? "#e2002f" : "#b9bdc4");
      g.addColorStop(1, red ? "#5a0a18" : "#2a2c31");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // The last stretch fades out, so the network ends in the silver above the next section.
    const fade = ctx.createLinearGradient(0, height * 0.55, 0, height);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = fade;
    ctx.fillRect(0, top, width, TILE);
    ctx.globalCompositeOperation = "source-over";
    canvas.toBlob((blob) => {
      if (!blob) return;
      if (image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);
      image.src = URL.createObjectURL(blob);
    });
  });
}
