// Letters and numbers as pen strokes, in a box one unit tall.
// The same strokes build the chubby 3D letters and guide the tracing game.

const line = (...n) => {
  const out = [];
  for (let i = 0; i < n.length - 2; i += 2) {
    const [x1, y1, x2, y2] = n.slice(i, i + 4);
    const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.04));
    for (let s = i ? 1 : 0; s <= steps; s++) {
      out.push([x1 + ((x2 - x1) * s) / steps, y1 + ((y2 - y1) * s) / steps]);
    }
  }
  return out;
};

/** Part of an ellipse, angles in degrees, 0 = right, 90 = top. */
const arc = (cx, cy, rx, ry, a0, a1) => {
  const steps = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 9));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
};

const join = (...parts) =>
  parts.flat().filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.004);

const glyph = (w, ...strokes) => ({ w, strokes });

export const GLYPHS = {
  A: glyph(0.86, line(0.43, 1, 0, 0), line(0.43, 1, 0.86, 0), line(0.16, 0.34, 0.7, 0.34)),
  B: glyph(
    0.64,
    line(0, 1, 0, 0),
    join(line(0, 1, 0.34, 1), arc(0.34, 0.765, 0.25, 0.235, 90, -90), line(0.34, 0.53, 0, 0.53)),
    join(line(0, 0.53, 0.37, 0.53), arc(0.37, 0.265, 0.27, 0.265, 90, -90), line(0.37, 0, 0, 0)),
  ),
  C: glyph(0.8, arc(0.45, 0.5, 0.45, 0.5, 45, 315)),
  D: glyph(
    0.74,
    line(0, 1, 0, 0),
    join(line(0, 1, 0.26, 1), arc(0.26, 0.5, 0.48, 0.5, 90, -90), line(0.26, 0, 0, 0)),
  ),
  E: glyph(0.58, line(0, 1, 0, 0), line(0, 1, 0.58, 1), line(0, 0.52, 0.5, 0.52), line(0, 0, 0.58, 0)),
  F: glyph(0.56, line(0, 1, 0, 0), line(0, 1, 0.56, 1), line(0, 0.52, 0.48, 0.52)),
  G: glyph(0.86, join(arc(0.45, 0.5, 0.45, 0.5, 48, 345), line(0.88, 0.42, 0.52, 0.42))),
  H: glyph(0.7, line(0, 1, 0, 0), line(0.7, 1, 0.7, 0), line(0, 0.5, 0.7, 0.5)),
  I: glyph(0.12, line(0.06, 1, 0.06, 0)),
  J: glyph(0.5, join(line(0.5, 1, 0.5, 0.26), arc(0.25, 0.26, 0.25, 0.26, 0, -160))),
  K: glyph(0.66, line(0, 1, 0, 0), line(0.62, 1, 0, 0.42), line(0.22, 0.6, 0.66, 0)),
  L: glyph(0.56, line(0, 1, 0, 0, 0.56, 0)),
  M: glyph(0.92, line(0, 0, 0.06, 1, 0.46, 0.28, 0.86, 1, 0.92, 0)),
  N: glyph(0.7, line(0, 0, 0, 1, 0.7, 0, 0.7, 1)),
  O: glyph(0.94, arc(0.47, 0.5, 0.47, 0.5, 90, 450)),
  P: glyph(
    0.6,
    line(0, 1, 0, 0),
    join(line(0, 1, 0.33, 1), arc(0.33, 0.73, 0.27, 0.27, 90, -90), line(0.33, 0.46, 0, 0.46)),
  ),
  Q: glyph(0.94, arc(0.47, 0.5, 0.47, 0.5, 90, 450), line(0.6, 0.26, 0.92, -0.04)),
  R: glyph(
    0.66,
    line(0, 1, 0, 0),
    join(line(0, 1, 0.35, 1), arc(0.35, 0.74, 0.27, 0.26, 90, -90), line(0.35, 0.48, 0, 0.48)),
    line(0.3, 0.48, 0.66, 0),
  ),
  S: glyph(0.62, join(arc(0.32, 0.745, 0.28, 0.255, 40, 270), arc(0.31, 0.25, 0.3, 0.25, 90, -140))),
  T: glyph(0.74, line(0.37, 1, 0.37, 0), line(0, 1, 0.74, 1)),
  U: glyph(0.7, join(line(0, 1, 0, 0.35), arc(0.35, 0.35, 0.35, 0.35, 180, 360), line(0.7, 0.35, 0.7, 1))),
  V: glyph(0.8, line(0, 1, 0.4, 0, 0.8, 1)),
  W: glyph(1.1, line(0, 1, 0.27, 0, 0.55, 0.8, 0.83, 0, 1.1, 1)),
  X: glyph(0.72, line(0, 1, 0.72, 0), line(0.72, 1, 0, 0)),
  Y: glyph(0.78, line(0, 1, 0.39, 0.5), line(0.78, 1, 0.39, 0.5, 0.39, 0)),
  Z: glyph(0.7, line(0, 1, 0.7, 1, 0, 0, 0.7, 0)),
  0: glyph(0.7, arc(0.35, 0.5, 0.35, 0.5, 90, 450)),
  1: glyph(0.3, line(0, 0.76, 0.24, 1, 0.24, 0)),
  2: glyph(0.66, join(arc(0.32, 0.7, 0.31, 0.3, 165, -28), line(0.59, 0.55, 0, 0, 0.66, 0))),
  3: glyph(0.62, join(arc(0.29, 0.76, 0.27, 0.24, 150, -90), arc(0.29, 0.26, 0.32, 0.26, 90, -150))),
  4: glyph(0.7, line(0.46, 1, 0, 0.32, 0.7, 0.32), line(0.5, 0.62, 0.5, 0)),
  5: glyph(0.64, join(line(0.56, 1, 0.1, 1, 0.05, 0.56), arc(0.3, 0.32, 0.33, 0.32, 130, -150))),
  6: glyph(0.66, join(arc(0.62, 0.36, 0.62, 0.64, 95, 180), arc(0.33, 0.31, 0.33, 0.31, 180, 540))),
  7: glyph(0.64, line(0, 1, 0.64, 1, 0.2, 0)),
  8: glyph(
    0.64,
    join(
      arc(0.32, 0.76, 0.26, 0.24, 90, 270),
      arc(0.32, 0.26, 0.32, 0.26, 90, -270),
      arc(0.32, 0.76, 0.26, 0.24, -90, 90),
    ),
  ),
  9: glyph(0.66, join(arc(0.33, 0.69, 0.33, 0.31, 0, 360), arc(0.04, 0.64, 0.62, 0.64, 0, -85))),
};

/** Cut a stroke wherever it turns sharply, so corners can be rounded. */
export function splitCorners(points, limit = 0.5) {
  const out = [[points[0]]];
  for (let i = 1; i < points.length; i++) {
    out.at(-1).push(points[i]);
    if (i === points.length - 1) break;
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const t1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const t2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    const turn = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1)));
    if (turn > limit) out.push([b]);
  }
  return out;
}

/**
 * Move along a stroke towards the finger. Only looks a little ahead, so the
 * number is always written in order, but it never punishes a wobbly line.
 */
export function advance(points, index, [x, y], reach = 0.24, ahead = 7) {
  let next = index;
  const last = Math.min(points.length - 1, index + ahead);
  for (let i = index; i <= last; i++) {
    if (Math.hypot(points[i][0] - x, points[i][1] - y) < reach) next = i;
  }
  return next;
}
