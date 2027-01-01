import { z } from "zod";
import type { N } from "./model";
const amount = z.number().finite().min(-10000).max(10000);
const text = z.string().max(128);
export const effects = [
  "blur",
  "contrast",
  "saturate",
  "brightness",
  "grayscale",
  "hue-rotate",
  "sepia",
] as const;
export const signals = [
  "time",
  "scroll",
  "pointer X",
  "pointer Y",
  "sound",
  "hand X",
  "hand Y",
  "pinch",
] as const;
export const operations = [
  "linear",
  "sine",
  "invert",
  "smooth",
  "step",
  "square",
] as const;
export const outputs = ["x", "y", "rotation", "opacity", "scale"] as const;
export const creative = {
  effects: z
    .array(z.object({ type: z.enum(effects), value: amount, on: z.boolean() }))
    .max(12)
    .optional(),
  refraction: amount.min(0).max(80).optional(),
  axes: z
    .object({
      width: amount,
      weight: amount,
      optical: amount,
      kern: z.boolean(),
      liga: z.boolean(),
      numbers: z.boolean(),
    })
    .optional(),
  warp: z
    .array(z.tuple([amount, amount]))
    .length(4)
    .optional(),
  curve: z
    .tuple([amount.min(0).max(1), amount, amount.min(0).max(1), amount])
    .optional(),
  graph: z
    .array(
      z.object({
        source: z.enum(signals),
        op: z.enum(operations),
        out: z.enum(outputs),
        gain: amount,
        offset: amount,
        rate: amount,
        begin: amount.min(0).max(1).optional(),
        end: amount.min(0).max(1).optional(),
      })
    )
    .max(12)
    .optional(),
  particles: z
    .object({
      count: amount.int().min(1).max(200),
      speed: amount,
      size: amount,
      force: amount,
      trail: z.boolean(),
    })
    .optional(),
  field: z
    .object({
      type: z.enum(["text", "email", "select", "range", "checkbox"]),
      variable: text,
      hint: text,
      options: text,
      required: z.boolean(),
    })
    .optional(),
  rule: z
    .object({
      variable: text,
      equals: text,
      otherwise: text,
      write: text,
      value: text,
    })
    .optional(),
  feed: z
    .object({
      url: z.string().max(1024).url().startsWith("https://"),
      path: text,
    })
    .optional(),
};
export function filterStack(n: N) {
  return (
    [
      n.blur ? "blur(" + n.blur + "px)" : "",
      ...(n.effects || [])
        .filter((f) => f.on)
        .map(
          (f) =>
            f.type +
            "(" +
            f.value +
            (f.type === "blur" ? "px" : f.type === "hue-rotate" ? "deg" : "%") +
            ")"
        ),
    ]
      .join(" ")
      .trim() || undefined
  );
}
// Map a unit square onto a quadrilateral in projective coordinates.
export function project(n: N) {
  if (!n.warp) return;
  const [[x, y], [a, b], [c, d], [u, v]] = n.warp;
  const dx = a - c,
    dy = b - d,
    ex = u - c,
    ey = v - d,
    p = x - a + c - u,
    q = y - b + d - v,
    det = dx * ey - dy * ex;
  if (Math.abs(det) < 1e-6) return;
  const g = (p * ey - q * ex) / det,
    h = (dx * q - dy * p) / det;
  return (
    "matrix3d(" +
    [
      a - x + g * a,
      ((b - y + g * b) * n.h) / n.w,
      0,
      g / n.w,
      ((u - x + h * u) * n.w) / n.h,
      v - y + h * v,
      0,
      h / n.h,
      0,
      0,
      1,
      0,
      x * n.w,
      y * n.h,
      0,
      1,
    ].join(",") +
    ")"
  );
}
export function easing(t: number, curve?: N["curve"]) {
  if (!curve || t <= 0 || t >= 1) return t;
  const bez = (a: number, b: number, k: number) =>
    3 * k * (1 - k) ** 2 * a + 3 * k * k * (1 - k) * b + k ** 3;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 16; i++) {
    const m = (lo + hi) / 2;
    if (bez(curve[0], curve[2], m) < t) lo = m;
    else hi = m;
  }
  return bez(curve[1], curve[3], (lo + hi) / 2);
}
export type Inputs = Record<(typeof signals)[number], number>;
export function evaluate(n: N, input: Inputs) {
  if (!n.graph?.length) return n;
  const out = { ...n };
  for (const node of n.graph) {
    const raw = input[node.source];
    const t =
      (node.source === "scroll"
        ? Math.max(
            0,
            Math.min(
              1,
              (raw - (node.begin ?? 0)) /
                Math.max(0.01, (node.end ?? 1) - (node.begin ?? 0))
            )
          )
        : raw) * node.rate;
    const k =
      node.op === "sine"
        ? 0.5 - 0.5 * Math.cos(t * 2 * Math.PI)
        : node.op === "invert"
          ? 1 - t
          : node.op === "square"
            ? t * t
            : node.op === "step"
              ? Number(t >= 0.5)
              : node.op === "smooth"
                ? easing(Math.min(1, Math.max(0, t)), [0.42, 0, 0.58, 1])
                : t;
    const value = k * node.gain + node.offset;
    if (node.out === "rotation") out.angle += value;
    else if (node.out === "opacity")
      out.opacity = Math.max(0, Math.min(1, value));
    else if (node.out === "scale") {
      const factor = Math.min(10, Math.max(0.01, value));
      out.x += (out.w * (1 - factor)) / 2;
      out.y += (out.h * (1 - factor)) / 2;
      out.w *= factor;
      out.h *= factor;
    } else out[node.out] += value;
  }
  return out;
}
