import { easing } from "./creative";
import type { N } from "./model";
export function spring(
  t: number,
  mass = 1,
  stiffness = 140,
  damping = 15,
  velocity = 0
) {
  const w = Math.sqrt(stiffness / mass),
    a = damping / (2 * mass),
    s = Math.sqrt(Math.abs(w * w - a * a));
  if (s < 0.0001) return 1 - Math.exp(-a * t) * (1 + (a - velocity) * t);
  return (
    1 -
    (a < w
      ? Math.exp(-a * t) *
        (Math.cos(s * t) + ((a - velocity) * Math.sin(s * t)) / s)
      : ((1 + (a - velocity) / s) * Math.exp((-a + s) * t) +
          (1 - (a - velocity) / s) * Math.exp((-a - s) * t)) /
        2)
  );
}
export function interpolate(a: N, b: N, t: number) {
  const next = { ...b };
  for (const k of ["x", "y", "w", "h", "angle", "opacity", "r"] as const)
    next[k] = a[k] + (b[k] - a[k]) * t;
  next.fill =
    "#" +
    [1, 3, 5]
      .map((i) => {
        const x = parseInt(a.fill.slice(i, i + 2), 16),
          y = parseInt(b.fill.slice(i, i + 2), 16);
        return Math.min(255, Math.max(0, Math.round(x + (y - x) * t)))
          .toString(16)
          .padStart(2, "0");
      })
      .join("");
  return next;
}
export function at(n: N, time: number) {
  const k = n.keys || [],
    a = [...k].reverse().find((v) => v.time <= time) || k[0],
    b = k.find((v) => v.time > time) || a;
  if (!a) return n;
  return interpolate(
    { ...n, ...a },
    { ...n, ...b },
    a === b
      ? 1
      : easing(Math.max(0, (time - a.time) / (b.time - a.time)), n.curve)
  );
}
