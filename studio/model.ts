import { creative } from "./creative";
import { z } from "zod";
const num = z.number().finite().min(-1e6).max(1e6);
const size = num.min(0.01);
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,90}$/);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const name = z.string().max(240);
const pt = z.object({
  x: num,
  y: num,
  cx: num.optional(),
  cy: num.optional(),
  ix: num.optional(),
  iy: num.optional(),
});
export const kinds = [
  "frame",
  "section",
  "group",
  "rect",
  "ellipse",
  "text",
  "path",
  "line",
  "star",
  "polygon",
  "arrow",
  "ring",
  "arc",
  "pie",
  "image",
  "icon",
  "comment",
] as const;
const constraint = z.enum(["start", "end", "center", "stretch", "scale"]);
export const stop = z.object({ color, at: num, alpha: num, x: num, y: num });
export const effect = z.object({
  x: num,
  y: num,
  blur: num.min(0).max(500),
  spread: num,
  color,
  alpha: num,
  inset: z.boolean(),
});
const key = z.object({
  time: num,
  x: num,
  y: num,
  w: size,
  h: size,
  angle: num,
  opacity: num,
  fill: color,
  r: num,
});
const node = z.object({
  ...creative,
  id,
  parent: id,
  page: id,
  order: num,
  kind: z.enum(kinds),
  name,
  x: num,
  y: num,
  w: size,
  h: size,
  angle: num,
  flipX: z.boolean().optional(),
  flipY: z.boolean().optional(),
  hidden: z.boolean().optional(),
  locked: z.boolean().optional(),
  clip: z.boolean().optional(),
  mask: id.optional(),
  invert: z.boolean().optional(),
  fill: color,
  opacity: num,
  alpha: num,
  stroke: color,
  sw: num.min(0),
  dash: z
    .string()
    .regex(/^[0-9., ]{0,80}$/)
    .optional(),
  cap: z.enum(["round", "square", "butt"]).optional(),
  join: z.enum(["round", "bevel", "miter"]).optional(),
  blend: z
    .enum([
      "normal",
      "multiply",
      "screen",
      "overlay",
      "darken",
      "lighten",
      "color-dodge",
      "color-burn",
      "hard-light",
      "soft-light",
      "difference",
      "exclusion",
      "hue",
      "saturation",
      "color",
      "luminosity",
    ])
    .optional(),
  r: num,
  corners: z.array(num).length(4).optional(),
  smooth: num.optional(),
  count: num.min(3).max(100).optional(),
  inner: num.optional(),
  sweep: num.optional(),
  d: z
    .string()
    .regex(/^[MLHVCSQTAZmlhvcsqtaz0-9+.,eE\s-]{1,600000}$/)
    .optional(),
  edges: z
    .array(
      z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()])
    )
    .max(20000)
    .optional(),
  points: z.array(pt).max(20000).optional(),
  closed: z.boolean().optional(),
  vw: size.optional(),
  vh: size.optional(),
  layout: z.enum(["free", "horizontal", "vertical"]).optional(),
  gap: num.optional(),
  crossGap: num.optional(),
  pad: z.array(num).length(4).optional(),
  align: z.enum(["start", "center", "end"]).optional(),
  justify: z.enum(["start", "center", "end", "between"]).optional(),
  wrap: z.boolean().optional(),
  absolute: z.boolean().optional(),
  cx: constraint.optional(),
  cy: constraint.optional(),
  widthMode: z.enum(["fixed", "fill", "hug"]).optional(),
  heightMode: z.enum(["fixed", "fill", "hug"]).optional(),
  gradient: z
    .enum(["solid", "linear", "radial", "angular", "diamond", "mesh"])
    .optional(),
  stops: z.array(stop).min(2).max(16).optional(),
  direction: num.optional(),
  fills: z
    .array(z.object({ color, alpha: num, visible: z.boolean() }))
    .max(16)
    .optional(),
  shadows: z.array(effect).max(12).optional(),
  blur: num.min(0).max(500).optional(),
  glass: num.optional(),
  light: num.optional(),
  text: z.string().max(20000).optional(),
  font: z
    .string()
    .regex(/^[a-zA-Z0-9 -]{1,80}$/)
    .optional(),
  fontSize: size.optional(),
  weight: num.optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  strike: z.boolean().optional(),
  spacing: num.optional(),
  leading: num.optional(),
  textAlign: z.enum(["start", "middle", "end"]).optional(),
  uppercase: z.boolean().optional(),
  onPath: id.optional(),
  offset: num.optional(),
  baseline: num.optional(),
  reverse: z.boolean().optional(),
  runs: z
    .array(
      z.object({ start: num, end: num, color, fontSize: size, font: name })
    )
    .max(100)
    .optional(),
  scene3d: z
    .object({
      glb: z
        .string()
        .max(1800000)
        .regex(/^[A-Za-z0-9+/=]+$/)
        .optional(),
      color,
      metal: num.min(0).max(1),
      light: num.min(0).max(10),
      camera: z.tuple([num, num, num]),
      target: z.tuple([num, num, num]),
    })
    .optional(),
  src: z
    .string()
    .max(3000000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/)
    .optional(),
  original: z
    .string()
    .max(3000000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/)
    .optional(),
  fit: z.enum(["fill", "fit", "tile", "crop"]).optional(),
  cropX: num.optional(),
  cropY: num.optional(),
  cropZoom: size.optional(),
  cropAngle: num.optional(),
  brightness: num.optional(),
  contrast: num.optional(),
  saturate: num.optional(),
  temp: num.optional(),
  tint: num.optional(),
  gray: num.optional(),
  exposure: num.optional(),
  main: z.boolean().optional(),
  componentSet: name.optional(),
  variant: name.optional(),
  instance: id.optional(),
  overrides: z.array(name).max(100).optional(),
  token: id.optional(),
  style: id.optional(),
  mode: name.optional(),
  target: id.optional(),
  url: z.string().url().startsWith("https://").optional(),
  action: z.enum(["go", "back", "link", "overlay", "close"]).optional(),
  trigger: z
    .enum(["click", "enter", "leave", "press", "drag", "key", "delay"])
    .optional(),
  key: name.optional(),
  delay: num.optional(),
  transition: z
    .enum(["instant", "fade", "slide", "smart", "spring"])
    .optional(),
  duration: num.optional(),
  ease: z
    .enum(["linear", "ease", "ease-in", "ease-out", "ease-in-out"])
    .optional(),
  scroll: z.enum(["none", "horizontal", "vertical", "both"]).optional(),
  fixed: z.boolean().optional(),
  start: z.boolean().optional(),
  label: name.optional(),
  keys: z.array(key).max(500).optional(),
  texture: z
    .enum([
      "none",
      "grain",
      "paper",
      "halftone",
      "dots",
      "clouds",
      "fractal",
      "dither",
      "organic",
      "marble",
      "fabric",
      "metal",
      "noise",
    ])
    .optional(),
  seed: num.optional(),
  scale: size.optional(),
  intensity: num.optional(),
  ink: color.optional(),
  grids: z
    .array(
      z.object({
        type: z.enum(["square", "columns", "rows"]),
        step: size,
        margin: num,
        gutter: num,
        color,
        alpha: num,
      })
    )
    .max(8)
    .optional(),
});
const token = z.object({
  id,
  name,
  light: name,
  dark: name,
  field: z.enum(["fill", "stroke", "r", "gap", "text", "fontSize", "hidden"]),
  alias: id.optional(),
});
const schema = z.object({
  workspace: name.optional(),
  version: z.literal(2),
  name,
  pages: z
    .array(
      z.object({
        id,
        name,
        folder: name.optional(),
        guides: z
          .array(z.object({ axis: z.enum(["x", "y"]), pos: num }))
          .max(300),
      })
    )
    .min(1)
    .max(100),
  nodes: z.array(node).max(12000),
  tokens: z.array(token).max(500),
  styles: z
    .array(
      z.object({
        id,
        name,
        props: node.pick({
          fill: true,
          stroke: true,
          sw: true,
          alpha: true,
          gradient: true,
          stops: true,
          shadows: true,
          font: true,
          fontSize: true,
          weight: true,
          grids: true,
        }),
      })
    )
    .max(500),
  mode: z.enum(["light", "dark"]),
});
export type Doc = z.infer<typeof schema>;
export type N = z.infer<typeof node>;
export type Point = z.infer<typeof pt>;
export type Box = Pick<N, "x" | "y" | "w" | "h">;
export const uid = () => crypto.randomUUID();
export const blank = (name = "Untitled"): Doc => ({
  version: 2,
  name,
  nodes: [],
  pages: [{ id: "first", name: "Page 1", guides: [] }],
  tokens: [],
  styles: [],
  mode: "light",
});
export function parse(input: unknown) {
  const d = schema.parse(input);
  const ids = new Set(["root"]);
  for (const n of [...d.pages, ...d.nodes, ...d.tokens, ...d.styles]) {
    if (ids.has(n.id)) throw Error("Duplicate id");
    ids.add(n.id);
  }
  const map = new Map(d.nodes.map((n) => [n.id, n]));
  for (const n of d.nodes) {
    if (!d.pages.some((p) => p.id === n.page)) throw Error("Missing page");
    let p = n,
      depth = 0;
    while (p.parent !== "root") {
      const next = map.get(p.parent);
      if (!next || next.page !== n.page || ++depth > 64)
        throw Error("Invalid hierarchy");
      p = next;
    }
  }
  for (const t of d.tokens) {
    let a = t,
      k = 0;
    while (a.alias) {
      const b = d.tokens.find((x) => x.id === a.alias);
      if (!b || ++k > 64) throw Error("Invalid alias");
      a = b;
    }
  }
  return d;
}
export function make(
  kind: N["kind"],
  page: string,
  x = 0,
  y = 0,
  props: Partial<N> = {}
): N {
  const line = ["line", "path", "icon"].includes(kind);
  return {
    id: uid(),
    parent: "root",
    order: 0,
    name: kind[0].toUpperCase() + kind.slice(1),
    kind,
    page,
    x,
    y,
    w: kind === "frame" ? 390 : 160,
    h: kind === "frame" ? 844 : kind === "text" ? 40 : 120,
    angle: 0,
    fill:
      kind === "frame"
        ? "#ffffff"
        : kind === "text"
          ? "#22232b"
          : kind === "section"
            ? "#454452"
            : kind === "comment"
              ? "#ffc855"
              : "#998cff",
    stroke: "#7865ff",
    sw: line ? 3 : 0,
    r: 0,
    alpha: line || kind === "group" ? 0 : 1,
    opacity: 1,
    ...props,
  };
}
export const children = (ns: N[], p: string) =>
  ns
    .filter((n) => n.parent === p)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
export function tree(ns: N[]) {
  const m = new Map<string, N[]>();
  for (const n of ns) {
    if (!m.has(n.parent)) m.set(n.parent, []);
    m.get(n.parent)!.push(n);
  }
  for (const list of m.values())
    list.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  return m;
}
export function family(ns: N[], ids: string[]) {
  const m = tree(ns),
    s = new Set(ids);
  for (const i of s) for (const n of m.get(i) || []) s.add(n.id);
  return s;
}
export function bounds(ns: Box[]): Box {
  if (!ns.length) return { x: 0, y: 0, w: 1, h: 1 };
  const x = Math.min(...ns.map((n) => n.x)),
    y = Math.min(...ns.map((n) => n.y));
  return {
    x,
    y,
    w: Math.max(1, Math.max(...ns.map((n) => n.x + n.w)) - x),
    h: Math.max(1, Math.max(...ns.map((n) => n.y + n.h)) - y),
  };
}
export function transform(n: N, p: Point, inverse = false) {
  const a = ((n.angle * Math.PI) / 180) * (inverse ? -1 : 1),
    c = Math.cos(a),
    s = Math.sin(a),
    fx = n.flipX ? -1 : 1,
    fy = n.flipY ? -1 : 1;
  const x = (p.x - n.w / 2 - (inverse ? n.x : 0)) * (inverse ? 1 : fx),
    y = (p.y - n.h / 2 - (inverse ? n.y : 0)) * (inverse ? 1 : fy);
  return {
    x: (x * c - y * s) * (inverse ? fx : 1) + n.w / 2 + (inverse ? 0 : n.x),
    y: (x * s + y * c) * (inverse ? fy : 1) + n.h / 2 + (inverse ? 0 : n.y),
  };
}
export function space(ns: N[], parent: string, p: Point, inverse = false) {
  const chain: N[] = [];
  while (parent !== "root" && chain.length < 65) {
    const n = ns.find((x) => x.id === parent);
    if (!n) break;
    chain.push(n);
    parent = n.parent;
  }
  return (inverse ? chain.reverse() : chain).reduce(
    (q, n) => transform(n, q, inverse),
    p
  );
}
export function world(ns: N[], n: N) {
  return bounds(
    [
      { x: 0, y: 0 },
      { x: n.w, y: 0 },
      { x: n.w, y: n.h },
      { x: 0, y: n.h },
    ].map((p) => ({ ...space(ns, n.parent, transform(n, p)), w: 0, h: 0 }))
  );
}
export function moveInto(ns: N[], n: N, parent: string) {
  if (family(ns, [n.id]).has(parent)) return;
  const c = space(
    ns,
    parent,
    space(ns, n.parent, { x: n.x + n.w / 2, y: n.y + n.h / 2 }),
    true
  );
  Object.assign(n, { x: c.x - n.w / 2, y: c.y - n.h / 2, parent });
}
export function cloneNodes(ns: N[], ids: string[], delta = 20, page?: string) {
  const set = family(ns, ids),
    map = new Map([...set].map((i) => [i, uid()]));
  return ns
    .filter((n) => set.has(n.id))
    .map((n) => ({
      ...n,
      id: map.get(n.id)!,
      page: page || n.page,
      parent: map.get(n.parent) || n.parent,
      x: n.x + (set.has(n.parent) ? 0 : delta),
      y: n.y + (set.has(n.parent) ? 0 : delta),
      target: map.get(n.target!) || n.target,
      mask: map.get(n.mask!) || n.mask,
      onPath: map.get(n.onPath!) || n.onPath,
      instance: map.get(n.instance!) || n.instance,
    }));
}
export function snap(v: number, dim: number, targets: number[], range: number) {
  let delta = range,
    line: number | undefined;
  for (const t of targets)
    for (const edge of [v, v + dim / 2, v + dim])
      if (Math.abs(edge - t) < Math.abs(delta)) {
        delta = t - edge;
        line = t;
      }
  return { value: line === undefined ? v : v + delta, line };
}
export const presets: Record<string, [number, number]> = {
  "iPhone 15": [393, 852],
  Android: [360, 800],
  Tablet: [800, 1280],
  iPad: [1024, 1366],
  Laptop: [1440, 900],
  Desktop: [1920, 1080],
  Ultrawide: [3440, 1440],
  Watch: [198, 242],
  "Social post": [1080, 1080],
  Slide: [1280, 720],
};
