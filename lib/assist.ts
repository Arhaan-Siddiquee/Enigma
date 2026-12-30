import { z } from "zod";
const num = z.number().finite().min(-1e6).max(1e6);
export const sample = z.object({
  x: num,
  y: num,
  w: num,
  h: num,
  kind: z.string().max(24),
  parent: z.string().max(90),
  id: z.string().max(90),
  fill: z.string().regex(/^#[a-f0-9]{6}$/i),
  fontSize: num.optional(),
});
type Sample = z.infer<typeof sample>;
function lum(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
}
export function analyze(nodes: Sample[]) {
  const issues: {
    id: string;
    problem: string;
    fix: Record<string, number | string>;
  }[] = [];
  const by = new Map(nodes.map((n) => [n.id, n]));
  for (const n of nodes) {
    const parent = by.get(n.parent);
    if (n.kind === "text" && parent) {
      const l = lum(n.fill),
        bg = lum(parent.fill);
      if (
        Math.max(l, bg) / Math.min(l, bg) <
        ((n.fontSize || 24) >= 24 ? 3 : 4.5)
      )
        issues.push({
          id: n.id,
          problem: "Low contrast against parent",
          fix: { fill: bg > 0.23 ? "#000000" : "#ffffff" },
        });
    }
    // Estimate alignment from the nearest cluster of sibling edges.
    for (const axis of ["x", "y"] as const) {
      const group = nodes.filter(
        (v) =>
          v.parent === n.parent &&
          v.id !== n.id &&
          Math.abs(v[axis] - n[axis]) <= 6
      );
      if (group.length < 2) continue;
      const median = group.map((v) => v[axis]).sort((a, b) => a - b)[
        Math.floor(group.length / 2)
      ];
      if (
        median !== n[axis] &&
        group.filter((v) => v[axis] === median).length > group.length / 2
      )
        issues.push({
          id: n.id,
          problem:
            "Off the common " +
            axis +
            " edge by " +
            Math.abs(median - n[axis]).toFixed(1) +
            " px",
          fix: { [axis]: median },
        });
    }
  }
  const last = nodes.at(-1);
  if (!last) return { issues };
  // Nearest-neighbor sequence prediction using previous sibling pairs as examples.
  const siblings = nodes.filter((n) => n.parent === last.parent);
  const pairs = siblings
    .slice(0, -1)
    .map((v, i) => ({
      v,
      next: siblings[i + 1],
      distance:
        Math.abs(v.w - last.w) +
        Math.abs(v.h - last.h) +
        (v.fill === last.fill ? 0 : 20),
    }))
    .filter((p) => p.v.kind === last.kind)
    .sort((a, b) => a.distance - b.distance);
  const best = pairs[0];
  const suggestion = best
    ? {
        source: best.next.id,
        x: last.x + best.next.x - best.v.x,
        y: last.y + best.next.y - best.v.y,
      }
    : { source: last.id, x: last.x, y: last.y + last.h + 16 };
  return { issues: issues.slice(0, 30), suggestion };
}
