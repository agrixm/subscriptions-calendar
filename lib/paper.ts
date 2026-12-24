export const HEIGHT = 332;
export const ABOVE = 236;
export const MARGIN = 32;
export const COLS = 32;
export const ROWS = 112;
export const INSET = 16;
export const GRID_TOP = 90;
export const GRID_HEIGHT = 227;

export type Turn = { progress: number; grip: number };
export const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Tangent angles at the binding and free edge. The loose end rolls over
// first. Towards the end both tangents point down behind the backing.
const knots = [
  [0, 0], [0.045, 1.38], [0.23, 2.08], [0.72, 2.75],
  [1.42, 3.66], [2.52, 4.95], [3.43, 5.33], [4.14, 5.53], [4.72, 5.67],
];
function tangent(p: number, field: number) {
  const t = p * (knots.length - 1);
  const i = Math.min(knots.length - 2, Math.floor(t));
  const u = t - i;
  const a = knots[i][field], b = knots[i+1][field];
  const m = (b - knots[Math.max(0, i-1)][field]) / 2;
  const n = (knots[Math.min(knots.length-1, i+2)][field] - a) / 2;
  return a + u * (m + u * (3*(b-a) - 2*m - n + u * (2*(a-b) + m+n)));
}

// Integrate along the paper's arc length instead of interpolating endpoints.
// The grid, labels, and sticker ink all use the original plane's UVs.
export function bend(positions: Float32Array, light: Float32Array, width: number,
                     { progress, grip }: Turn) {
  const p = clamp(progress);
  const root = tangent(p, 0), tip = tangent(p, 1);
  const tension = Math.sin(Math.PI * p);
  let bottom = 0, top = 0;
  for (let col = 0; col <= COLS; col++) {
    const x = col * 2 / COLS - 1;
    const twist = tension * (0.17 * x * grip + 0.058 * x ** 6);
    let y = 0, z = 0;
    for (let row = 0; row <= ROWS; row++) {
      const fraction = row / ROWS;
      const s = Math.max(0, (row - 0.5) / ROWS);
      const angle = root + (tip - root) * s * (0.64 + 0.36*s) + twist * s * s;
      const normal = Math.cos(angle);
      if (row) {
        y += HEIGHT / ROWS * normal;
        z += HEIGHT / ROWS * Math.sin(angle);
      }
      const zoom = 1 / (1 - z / 2800);
      // As the back rolls away, foreshorten the portion above the hinge.
      const screenY = y < 0 ? y / (1 - y / 320) : y * zoom;
      const i = row * (COLS + 1) + col;
      positions[i*3] = x * width / 2 * zoom;
      positions[i*3+1] = -screenY;
      positions[i*3+2] = z;
      light[i] = 1 - tension * (0.025 + 0.108 * (1-Math.abs(normal))
        + 0.046 * Math.sin(angle * 2 + 0.18) + 0.045 * fraction ** 10);
      if (z >= 0) bottom = Math.max(bottom, screenY);
      top = Math.min(top, screenY);
    }
  }
  return { bottom, top };
}
