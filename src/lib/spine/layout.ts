/**
 * Where the backbone runs, in page pixels. It rises out of the mist under the observatory, runs down past the
 * pinned Work scene (moving with the page while the projects stay pinned), and its foot lands on the top of the
 * Learning section, where it splits into roots and the roots become a network that fades out above Skills.
 */

export interface Layout {
  /** Viewport, in CSS pixels. */
  W: number;
  H: number;
  /** Scale for viewport heights other than 900. */
  unit: number;
  /** CSS pixels per unit of the 3D model. */
  S: number;
  /** Page x where the column comes up, under the observatory, and page y of the mist line it comes up through. */
  groundX: number;
  mist: number;
  /** Page y of the top of the pinned scene, and how far the page scrolls while it is pinned. */
  pinTop: number;
  travel: number;
  /** Page y of the column's foot: the top of the Learning section. */
  foot: number;
  /** Page y where the network has faded out: the top of the Skills section. */
  end: number;
}

const top = (el: Element) => el.getBoundingClientRect().top + scrollY;

export function measure(runway: HTMLElement): Layout | null {
  const hero = document.getElementById("top");
  const learning = document.getElementById("learning");
  const skills = document.getElementById("skills");
  if (!hero || !learning || !skills) return null;
  const W = document.documentElement.clientWidth;
  const H = innerHeight;
  const unit = Math.min(1.3, Math.max(0.7, H / 900));
  const heroBottom = hero.getBoundingClientRect().bottom + scrollY;
  // The hero's rock fades into silver over its last 16rem (.night-fade); the column shows from about halfway down that fade.
  const fade = parseFloat(getComputedStyle(document.documentElement).fontSize) * 16;
  return {
    W,
    H,
    unit,
    S: 176 * unit,
    groundX: W * 0.59,
    mist: heroBottom - fade * 0.55,
    pinTop: top(runway),
    travel: Math.max(0, runway.offsetHeight - H),
    foot: top(learning),
    end: top(skills),
  };
}

export interface Root {
  /** Page pixels: start at the foot, a control point, the end. */
  a: [number, number];
  b: [number, number];
  c: [number, number];
  /** How far the middle of the root swings toward or away from the viewer, in model units. */
  z: number;
  /** Heading at the end, where the network takes over. */
  angle: number;
}

/** Six roots leave the foot, drop, then fan out. The shader draws them as chrome; the network carries on from their ends. */
export function roots(l: Layout): Root[] {
  const x = l.W / 2;
  const y = l.foot;
  const u = l.unit;
  return [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map((t, i) => {
    const dx = -Math.sin(t);
    const dy = Math.cos(t);
    const b: [number, number] = [x + dx * 50 * u, y + (80 + dy * 20) * u];
    const c: [number, number] = [x + dx * 230 * u, y + (60 + dy * 150) * u];
    return { a: [x, y], b, c, z: i % 2 ? 0.35 : -0.35, angle: Math.atan2(c[1] - b[1], c[0] - b[0]) };
  });
}
