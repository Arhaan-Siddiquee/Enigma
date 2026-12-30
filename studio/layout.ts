import { syncInstances } from "./tools";
import { Doc, N, tree } from "./model";
export function constrain(child: N, old: N, parent: N) {
  for (const horizontal of [true, false]) {
    const pos = horizontal ? "x" : "y",
      dim = horizontal ? "w" : "h",
      c = horizontal ? child.cx : child.cy;
    const diff = parent[dim] - old[dim],
      ratio = parent[dim] / old[dim];
    if (c === "end") child[pos] += diff;
    if (c === "center") child[pos] += diff / 2;
    if (c === "stretch") child[dim] = Math.max(1, child[dim] + diff);
    if (c === "scale") {
      child[pos] *= ratio;
      child[dim] = Math.max(1, child[dim] * ratio);
    }
  }
}
export function lines(n: N) {
  const text = n.uppercase ? n.text?.toUpperCase() : n.text,
    fs = n.fontSize || 24;
  const ctx =
    typeof document !== "undefined"
      ? document.createElement("canvas").getContext("2d")
      : null;
  if (ctx)
    ctx.font =
      (n.italic ? "italic " : "") +
      (n.weight || 400) +
      " " +
      fs +
      'px "' +
      (n.font || "Arial") +
      '"';
  const measure = (s: string) =>
    (ctx?.measureText(s).width ?? s.length * fs * 0.6) +
    s.length * (n.spacing || 0);
  const rows: string[] = [];
  for (const line of (text || "").split("\n")) {
    let buf = "";
    for (const word of line.split(/(\s+)/)) {
      if (buf && n.widthMode !== "hug" && measure(buf + word) > n.w) {
        rows.push(buf);
        buf = "";
      }
      buf += word;
    }
    rows.push(buf);
  }
  return {
    rows,
    w: Math.max(1, ...rows.map(measure)),
    h: Math.max(1, rows.length * (n.leading || 1.25) * fs),
  };
}
function flow(n: N, list: N[]) {
  const row = n.layout === "horizontal",
    x = row ? "x" : "y",
    y = row ? "y" : "x",
    w = row ? "w" : "h",
    h = row ? "h" : "w",
    wm = row ? "widthMode" : "heightMode",
    hm = row ? "heightMode" : "widthMode";
  const [t, r, b, l] = n.pad || [0, 0, 0, 0],
    start = row ? l : t,
    end = row ? r : b,
    top = row ? t : l,
    bottom = row ? b : r,
    gap = n.gap ?? 12;
  const span = (arr: N[]) =>
    arr.reduce((a, c) => a + c[w], 0) + gap * Math.max(0, arr.length - 1);
  if (n[wm] === "hug") n[w] = Math.max(1, span(list) + start + end);
  const available = n[w] - start - end,
    groups: N[][] = [[]];
  let used = 0;
  for (const c of list) {
    if (n.wrap && used && used + c[w] > available) {
      groups.push([]);
      used = 0;
    }
    groups[groups.length - 1].push(c);
    used += gap + c[w];
  }
  let cross = top;
  for (const group of groups) {
    const grow = group.filter((c) => c[wm] === "fill");
    if (grow.length && n[wm] !== "hug") {
      const free = available - span(group) + grow.reduce((s, c) => s + c[w], 0);
      for (const c of grow) c[w] = Math.max(1, free / grow.length);
    }
    const depth =
      n[hm] !== "hug" && !n.wrap
        ? n[h] - top - bottom
        : Math.max(0, ...group.map((c) => c[h]));
    const extra = available - span(group);
    let cursor =
      start +
      (n.justify === "center" ? extra / 2 : n.justify === "end" ? extra : 0);
    for (const c of group) {
      if (c[hm] === "fill") c[h] = Math.max(1, depth);
      c[x] = cursor;
      c[y] =
        cross +
        (depth - c[h]) *
          (n.align === "center" ? 0.5 : n.align === "end" ? 1 : 0);
      cursor +=
        c[w] +
        gap +
        (n.justify === "between" ? extra / Math.max(1, group.length - 1) : 0);
    }
    cross += depth + (n.crossGap ?? gap);
  }
  if (n[hm] === "hug") n[h] = Math.max(1, cross - (n.crossGap ?? gap) + bottom);
}
export function layout(d: Doc, before?: Doc) {
  syncInstances(d, before);
  const m = tree(d.nodes),
    by = new Map(d.nodes.map((n) => [n.id, n])),
    old = new Map(before?.nodes.map((n) => [n.id, n]));
  const resolved = new Set<string>();
  function apply(n: N, depth = 0) {
    if (resolved.has(n.id) || depth > 64) return;
    resolved.add(n.id);
    const main = by.get(n.instance || "");
    if (main) apply(main, depth + 1);
    if (main)
      for (const [k, v] of Object.entries(main))
        if (
          ![
            "id",
            "name",
            "page",
            "parent",
            "x",
            "y",
            "order",
            "instance",
            "main",
            "overrides",
            "locked",
            "hidden",
          ].includes(k) &&
          !n.overrides?.includes(k)
        )
          Object.assign(n, { [k]: v });
    const style = d.styles.find((s) => s.id === n.style);
    if (style)
      for (const [k, v] of Object.entries(style.props))
        if (!n.overrides?.includes(k)) Object.assign(n, { [k]: v });
    let token = d.tokens.find((t) => t.id === n.token);
    const field = token?.field;
    for (let i = 0; token?.alias && i < 64; i++) {
      const alias = token.alias;
      token = d.tokens.find((t) => t.id === alias);
    }
    if (token && field && !n.overrides?.includes(field)) {
      const value = (n.mode || d.mode) === "dark" ? token.dark : token.light;
      if (field === "text") n.text = value;
      else if (field === "hidden") n.hidden = value === "true";
      else if (field === "fill" || field === "stroke") {
        if (/^#[0-9a-f]{6}$/i.test(value)) n[field] = value;
      } else if (Number.isFinite(+value)) n[field] = Math.max(0.1, +value);
    }
    if (
      n.kind === "text" &&
      (n.widthMode === "hug" || n.heightMode === "hug")
    ) {
      const box = lines(n);
      if (n.widthMode === "hug") n.w = box.w;
      if (n.heightMode === "hug") n.h = box.h;
    }
  }
  for (const n of d.nodes) if (!n.instance) apply(n);
  for (const n of d.nodes) if (n.instance) apply(n);
  function visit(n: N, pass: number) {
    const kids = m.get(n.id) || [],
      auto = n.layout && n.layout !== "free",
      prev = old.get(n.id);
    if (pass === 0) kids.forEach((c) => visit(c, pass));
    if (pass === 1 && prev)
      for (const c of kids)
        if ((!auto || c.absolute) && old.get(c.id)?.parent === n.id)
          constrain(c, prev, n);
    if (auto)
      flow(
        n,
        kids.filter((c) => !c.hidden && !c.absolute)
      );
    if (pass === 1) kids.forEach((c) => visit(c, pass));
  }
  for (const root of m.get("root") || []) {
    visit(root, 0);
    visit(root, 1);
  }
  return d;
}
