/**
 * The hero scene: a half-built observatory whose telescope points at the dot of the "i" in Nabil.
 * The name is sized in vw, so everything here is in vw too, measured from the top of the name.
 * scripts/render-observatory.mjs draws one picture per screen shape from these numbers; run it after changing them.
 */

/** Centre of the dot of the "i" in the display face at the size Hero.tsx sets it. */
export const STAR = { x: 84.03, y: 6.6 };

/** Height of the telescope's pivot above the base, in units. Must match PIV in scripts/observatory.glsl. */
export const PIVOT = 0.98;

export interface Shape {
  name: string;
  /** Screens this picture is for. The first match wins. */
  media: string;
  /** Centre of the building's base, and the size of one unit (the dome's radius). */
  x: number;
  y: number;
  unit: number;
  /** Height of the picture: enough for the tallest hero in the range. */
  height: number;
  /** Rendered widths in pixels. */
  widths: number[];
}

export const SHAPES: Shape[] = [
  { name: "wide", media: "(min-aspect-ratio: 39/20)", x: 62, y: 39.5, unit: 14.2, height: 70, widths: [1440, 2400] },
  { name: "desktop", media: "(min-aspect-ratio: 3/2)", x: 62, y: 44.5, unit: 15.8, height: 86, widths: [1440, 2400] },
  { name: "square", media: "(min-aspect-ratio: 17/20)", x: 66.5, y: 50, unit: 17, height: 142, widths: [1440] },
  { name: "tablet", media: "(min-aspect-ratio: 31/50)", x: 52, y: 70, unit: 22, height: 190, widths: [1440] },
  { name: "phone", media: "all", x: 47.7, y: 90, unit: 28, height: 256, widths: [1080] },
];
