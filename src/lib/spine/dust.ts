/**
 * A chrome object as dust. At rest it draws as its poster. When the pointer passes through it, the grains near
 * the pointer's path fly off along the stroke and away from it; the rest hold the shape, and every grain drifts
 * back home within about a second.
 */

const GRID = 200;

export class Dust {
  readonly image: HTMLImageElement;
  /** Home of each grain, 0 to 1 across the picture. */
  private readonly u: Float32Array;
  private readonly v: Float32Array;
  private readonly color: string[];
  /** Offset and velocity of each grain, in pixels of the picture as drawn. */
  private readonly dx: Float32Array;
  private readonly dy: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  readonly count: number;
  /** Largest offset of any grain. Under half a pixel the poster is drawn instead. */
  energy = 0;

  constructor(image: HTMLImageElement) {
    this.image = image;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = GRID;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0, GRID, GRID);
    const px = ctx.getImageData(0, 0, GRID, GRID).data;
    const u: number[] = [];
    const v: number[] = [];
    this.color = [];
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const q = (j * GRID + i) * 4;
        const a = px[q + 3] / 255;
        if (a < 0.35) continue;
        u.push((i + 0.5) / GRID);
        v.push((j + 0.5) / GRID);
        this.color.push(`rgba(${px[q]},${px[q + 1]},${px[q + 2]},${a.toFixed(2)})`);
      }
    }
    this.u = Float32Array.from(u);
    this.v = Float32Array.from(v);
    this.count = u.length;
    this.dx = new Float32Array(this.count);
    this.dy = new Float32Array(this.count);
    this.vx = new Float32Array(this.count);
    this.vy = new Float32Array(this.count);
  }

  /**
   * The pointer moved from (ax, ay) to (bx, by), in screen pixels, over the object drawn at (x, y) with this size.
   * Grains within reach of that stroke are thrown.
   */
  strike(x: number, y: number, size: number, ax: number, ay: number, bx: number, by: number) {
    const reach = size * 0.11;
    const mx = bx - ax;
    const my = by - ay;
    const len2 = mx * mx + my * my;
    if (len2 < 1) return;
    const len = Math.sqrt(len2);
    const speed = Math.min(len, 60) / 60;
    for (let n = 0; n < this.count; n++) {
      const px = x + this.u[n] * size + this.dx[n];
      const py = y + this.v[n] * size + this.dy[n];
      const t = Math.max(0, Math.min(1, ((px - ax) * mx + (py - ay) * my) / len2));
      const ox = px - (ax + mx * t);
      const oy = py - (ay + my * t);
      const d = Math.hypot(ox, oy);
      if (d > reach) continue;
      const f = (1 - d / reach) ** 2 * (0.4 + speed);
      const jitter = (Math.random() - 0.5) * 0.9;
      const ux = d ? ox / d : 0;
      const uy = d ? oy / d : 0;
      const push = f * (6 + Math.random() * 10);
      const carry = f * (4 + Math.random() * 7);
      this.vx[n] += (ux * Math.cos(jitter) - uy * Math.sin(jitter)) * push + (mx / len) * carry;
      this.vy[n] += (uy * Math.cos(jitter) + ux * Math.sin(jitter)) * push + (my / len) * carry;
    }
    this.energy = Math.max(this.energy, 1);
  }

  /** Advances the grains by dt frames of 60 Hz. Returns whether any are still away from home. */
  step(dt: number) {
    if (this.energy < 0.5) return false;
    const drag = Math.pow(0.88, dt);
    const pull = 0.012 * dt;
    let energy = 0;
    for (let n = 0; n < this.count; n++) {
      if (this.dx[n] === 0 && this.dy[n] === 0 && this.vx[n] === 0 && this.vy[n] === 0) continue;
      this.vx[n] = (this.vx[n] - this.dx[n] * pull) * drag;
      this.vy[n] = (this.vy[n] - this.dy[n] * pull) * drag;
      this.dx[n] += this.vx[n] * dt;
      this.dy[n] += this.vy[n] * dt;
      const e = Math.abs(this.dx[n]) + Math.abs(this.dy[n]);
      if (e < 0.05 && Math.abs(this.vx[n]) + Math.abs(this.vy[n]) < 0.05) {
        this.dx[n] = this.dy[n] = this.vx[n] = this.vy[n] = 0;
      } else if (e > energy) energy = e;
    }
    this.energy = energy;
    return energy >= 0.5;
  }

  private scratch?: HTMLCanvasElement;
  private sized?: HTMLCanvasElement;
  private soft?: HTMLCanvasElement;

  /** The poster resized once to about the largest size it is drawn at, so frames don't scale 1500px down. */
  private picture() {
    if (!this.sized) {
      const px = Math.min(this.image.naturalWidth, 900);
      const c = (this.sized = document.createElement("canvas"));
      c.width = c.height = px;
      c.getContext("2d")!.drawImage(this.image, 0, 0, px, px);
    }
    return this.sized;
  }

  /** Behind the spine the object is out of focus. The blur is made once, not every frame. */
  blurred() {
    if (!this.soft) {
      const c = (this.soft = document.createElement("canvas"));
      c.width = c.height = 400;
      const sc = c.getContext("2d")!;
      sc.filter = "blur(3px)";
      sc.drawImage(this.picture(), 0, 0, 400, 400);
    }
    return this.soft;
  }

  draw(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
    if (this.energy < 0.5) {
      ctx.drawImage(this.picture(), x, y, size, size);
      return;
    }
    // The picture stays sharp: draw it, cut out the grains that have left, then draw those as dust.
    const px = Math.ceil(size);
    const scratch = (this.scratch ??= document.createElement("canvas"));
    if (scratch.width !== px) scratch.width = scratch.height = px;
    const sc = scratch.getContext("2d")!;
    sc.globalCompositeOperation = "source-over";
    sc.clearRect(0, 0, px, px);
    sc.drawImage(this.picture(), 0, 0, px, px);
    sc.globalCompositeOperation = "destination-out";
    const cell = size / GRID;
    for (let n = 0; n < this.count; n++) {
      if (Math.abs(this.dx[n]) + Math.abs(this.dy[n]) < 1) continue;
      sc.fillRect(this.u[n] * size - cell / 2 - 0.3, this.v[n] * size - cell / 2 - 0.3, cell + 0.6, cell + 0.6);
    }
    ctx.drawImage(scratch, x, y);
    for (let n = 0; n < this.count; n++) {
      const off = Math.abs(this.dx[n]) + Math.abs(this.dy[n]);
      if (off < 1) continue;
      const s = Math.max(0.7, cell * (1 - Math.min(off, 120) / 200));
      ctx.fillStyle = this.color[n];
      ctx.fillRect(x + this.u[n] * size + this.dx[n] - s / 2, y + this.v[n] * size + this.dy[n] - s / 2, s, s);
    }
  }
}
