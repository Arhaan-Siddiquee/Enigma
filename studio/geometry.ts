import { N, Point, make, bounds } from "./model";
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(x, b));
export function path(points: Point[], closed = false) {
  if (!points.length) return "";
  const list = closed ? [...points, points[0]] : points;
  return (
    list
      .map((p, i) => {
        if (!i) return "M" + p.x + " " + p.y;
        const a = list[i - 1];
        return (
          (a.cx != null || p.ix != null
            ? "C" +
              [a.cx ?? a.x, a.cy ?? a.y, p.ix ?? p.x, p.iy ?? p.y].join(" ") +
              " "
            : "L") +
          p.x +
          " " +
          p.y
        );
      })
      .join(" ") + (closed ? "Z" : "")
  );
}
export function shape(n: N) {
  const { w, h } = n,
    x = w / 2,
    y = h / 2;
  if (n.edges && n.points) {
    const points = n.points;
    return n.edges
      .map(([a, b]) =>
        points[a] && points[b] ? path([points[a], points[b]]) : ""
      )
      .join(" ");
  }
  if (n.points) return path(n.points, n.closed);
  if (n.d) return n.d;
  if (n.kind === "line") return "M0 0L" + w + " " + h;
  if (n.kind === "arrow")
    return path(
      [
        [0, 0.36],
        [0.62, 0.36],
        [0.62, 0],
        [1, 0.5],
        [0.62, 1],
        [0.62, 0.64],
        [0, 0.64],
      ].map(([a, b]) => ({ x: a * w, y: b * h })),
      true
    );
  if (n.kind === "star" || n.kind === "polygon") {
    const star = n.kind === "star",
      count = Math.round(n.count || 5) * (star ? 2 : 1);
    return path(
      Array.from({ length: count }, (_, i) => {
        const a = (i * 2 * Math.PI) / count,
          r = star && i % 2 ? n.inner ?? 0.48 : 1;
        return { x: x + x * r * Math.sin(a), y: y - y * r * Math.cos(a) };
      }),
      true
    );
  }
  if (["ellipse", "ring", "arc", "pie"].includes(n.kind)) {
    const arc = n.kind === "arc" || n.kind === "pie",
      a = ((arc ? clamp(n.sweep || 220, 1, 359.99) : 359.999) * Math.PI) / 180;
    const segment = (r: number) =>
      "M" +
      x +
      " " +
      (y - y * r) +
      "A" +
      x * r +
      " " +
      y * r +
      " 0 " +
      (a > Math.PI ? 1 : 0) +
      " 1 " +
      (x + x * r * Math.sin(a)) +
      " " +
      (y - y * r * Math.cos(a));
    return (
      segment(1) +
      (n.kind === "arc"
        ? ""
        : n.kind === "pie"
          ? "L" + x + " " + y + "Z"
          : n.kind === "ring"
            ? "Z" + segment(n.inner ?? 0.65) + "Z"
            : "Z")
    );
  }
  const [a, b, c, d] = (n.corners || Array(4).fill(n.r)).map((r) =>
    clamp(r, 0, Math.min(x, y))
  );
  const k = 0.448 - 0.32 * (n.smooth || 0);
  return [
    "M",
    a,
    0,
    "H",
    w - b,
    "C",
    w - b * k,
    0,
    w,
    b * k,
    w,
    b,
    "V",
    h - c,
    "C",
    w,
    h - c * k,
    w - c * k,
    h,
    w - c,
    h,
    "H",
    d,
    "C",
    d * k,
    h,
    0,
    h - d * k,
    0,
    h - d,
    "V",
    a,
    "C",
    0,
    a * k,
    a * k,
    0,
    a,
    0,
    "Z",
  ].join(" ");
}
export function vector(n: N, points: Point[]) {
  const b = bounds(points.map((p) => ({ ...p, w: 0, h: 0 })));
  return {
    ...n,
    ...b,
    vw: b.w,
    vh: b.h,
    points: points.map((p) => ({
      x: p.x - b.x,
      y: p.y - b.y,
      ...(p.cx != null
        ? { cx: p.cx - b.x, cy: p.cy! - b.y, ix: p.ix! - b.x, iy: p.iy! - b.y }
        : {}),
    })),
  };
}
export async function boolean(
  ns: N[],
  op: "unite" | "intersect" | "exclude" | "subtract"
) {
  const paper = (await import("paper")).default;
  const scope = new paper.PaperScope();
  scope.setup(new scope.Size(1, 1));
  try {
    const paths = ns.map((n) => {
      const a = new scope.CompoundPath(shape(n));
      a.fillRule = "evenodd";
      a.scale(n.w / (n.vw || n.w), n.h / (n.vh || n.h), new scope.Point(0, 0));
      a.translate(new scope.Point(n.x, n.y));
      a.rotate(n.angle, new scope.Point(n.x + n.w / 2, n.y + n.h / 2));
      return a;
    });
    let result: paper.PathItem = paths[0];
    for (const p of paths.slice(1)) result = result[op](p);
    const { x, y, width: w, height: h } = result.bounds;
    if (w < 0.01 || h < 0.01) throw Error("Empty region");
    result.translate(new scope.Point(-x, -y));
    return make("path", ns[0].page, x, y, {
      parent: ns[0].parent,
      w,
      h,
      vw: w,
      vh: h,
      d: result.pathData,
      alpha: 1,
      fill: ns[0].fill,
      sw: 0,
      name: op,
    });
  } finally {
    scope.project.remove();
  }
}
export function texture(n: N, gradient = false) {
  const canvas = document.createElement("canvas"),
    size = 128;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D,
    data = ctx.createImageData(size, size);
  let seed = n.seed ?? 1;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const grid = Array.from({ length: 4096 }, rand);
  const noise = (x: number, y: number) => {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b;
    const g = (i: number, j: number) => grid[(i & 63) + 64 * (j & 63)];
    return (
      (1 - u) * ((1 - v) * g(a, b) + v * g(a, b + 1)) +
      u * ((1 - v) * g(a + 1, b) + v * g(a + 1, b + 1))
    );
  };
  const rgb = (s: string) =>
    [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const ink = rgb(n.ink || "#000000"),
    stops = n.stops?.map((s) => ({ ...s, rgb: rgb(s.color) })) || [];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / size,
        y = j / size,
        u = x - 0.5,
        v = y - 0.5;
      let col = ink,
        alpha = rand();
      if (gradient && stops.length) {
        const t =
          n.gradient === "angular"
            ? (Math.atan2(v, u) / Math.PI / 2 + 1 + (n.direction || 0) / 360) %
              1
            : Math.abs(u) + Math.abs(v);
        const weights = stops.map(
          (s) =>
            1 /
            (0.0005 +
              (n.gradient === "mesh"
                ? (x - s.x) ** 2 + (y - s.y) ** 2
                : (t - s.at) ** 2))
        );
        const total = weights.reduce((a, b) => a + b, 0);
        col = [0, 1, 2].map(
          (k) => weights.reduce((a, w, i) => a + w * stops[i].rgb[k], 0) / total
        );
        alpha = weights.reduce((a, w, i) => a + w * stops[i].alpha, 0) / total;
      } else
        switch (n.texture) {
          case "marble":
            alpha =
              0.5 +
              0.48 *
                Math.sin(
                  24 * x + 10 * noise(4 * x, 4 * y) + 4 * noise(12 * x, 12 * y)
                );
            break;
          case "metal":
            alpha =
              0.5 +
              0.32 * Math.sin(12 * (x + y)) +
              0.17 * Math.sin(320 * y + rand());
            break;
          case "fabric":
            alpha =
              0.42 +
              0.25 * Math.cos(i * 1.57) * Math.sin(j * 1.57) +
              rand() * 0.18;
            break;
          case "paper":
            alpha = 0.4 * alpha + 0.6 * noise(x * 10, y * 50);
            break;
          case "dots":
          case "halftone":
            alpha =
              Math.hypot((i % 12) - 6, (j % 12) - 6) <
              (n.texture === "dots" ? 2 : 5 * x)
                ? 1
                : 0;
            break;
          case "dither":
            alpha = alpha > 0.5 ? 1 : 0;
            break;
          case "clouds":
          case "fractal":
            alpha =
              noise(x * 4, y * 4) * 0.55 +
              noise(x * 8, y * 8) * 0.3 +
              noise(x * 16, y * 16) * 0.15;
            if (n.texture === "fractal") alpha = Math.abs(2 * alpha - 1);
            break;
          case "organic":
            alpha = 0.5 + 0.5 * Math.sin(18 * noise(5 * x, 5 * y));
            break;
          case "grain":
            alpha = alpha ** 3;
        }
      data.data.set([...col, 255 * alpha], 4 * (j * size + i));
    }
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL();
}
