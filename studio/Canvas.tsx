import { useRef, useState, useEffect, PointerEvent } from "react";
import { Editor } from "./useEditor";
import { Scene } from "./Scene";
import {
  N,
  Point,
  make,
  world,
  space,
  family,
  bounds,
  moveInto,
  snap,
  Box,
  Doc,
} from "./model";
import { layout } from "./layout";
import { vector, path, boolean } from "./geometry";
import { Map as MapIcon, Minus, Plus, Maximize, Scan } from "lucide-react";

const inside = (b: Box, p: Point) =>
  p.x >= b.x && p.y >= b.y && p.x <= b.x + b.w && p.y <= b.y + b.h;
type Drag = {
  mode: string;
  p: Point;
  keys: string[];
  node?: N;
  draft?: N;
  source: Doc;
  points?: Point[];
  index?: number;
  axis?: "x" | "y";
  control?: string;
};
export function Canvas({
  e,
  menu,
}: {
  e: Editor;
  menu: (x: number, y: number) => void;
}) {
  const { cam, size, tool, selected, n, nodes, by, select, prefs, page, doc } =
      e,
    z = cam.z;
  const ref = useRef<SVGSVGElement>(null),
    drag = useRef<Drag>(),
    pan = useRef(false),
    previous = useRef(e),
    cursor = useRef<Point>({ x: 0, y: 0 });
  const [marquee, box] = useState<Box>(),
    [guides, show] = useState<Point | Partial<Point>>({}),
    [measure, distance] = useState<Box>(),
    [pen, points] = useState<Point[]>([]),
    [end, tip] = useState<Point>(),
    [editing, edit] = useState(""),
    [chat, say] = useState("");
  const view = { x: -cam.x / z, y: -cam.y / z, w: size.w / z, h: size.h / z };
  useEffect(() => {
    previous.current = e;
  });
  useEffect(() => {
    const svg = ref.current!;
    const ro = new ResizeObserver(([r]) =>
      previous.current.resize({
        w: r.contentRect.width,
        h: r.contentRect.height,
      })
    );
    ro.observe(svg);
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const t = previous.current;
      if (ev.ctrlKey || ev.metaKey || Math.abs(ev.deltaY) >= 80)
        t.zoom(t.cam.z * Math.exp(-ev.deltaY * 0.002), {
          x: ev.offsetX,
          y: ev.offsetY,
        });
      else
        t.camera({ ...t.cam, x: t.cam.x - ev.deltaX, y: t.cam.y - ev.deltaY });
    };
    svg.addEventListener("wheel", wheel, { passive: false });
    return () => {
      ro.disconnect();
      svg.removeEventListener("wheel", wheel);
    };
  }, []);
  function finish(closed = false) {
    if (pen.length > 1)
      e.add([
        vector(
          make("path", page.id, 0, 0, { closed, alpha: closed ? 1 : 0 }),
          pen
        ),
      ]);
    points([]);
    tip(undefined);
  }
  useEffect(() => {
    function key(ev: KeyboardEvent) {
      if (
        (ev.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]"
        )
      )
        return;
      if (ev.code === "Space") {
        ev.preventDefault();
        pan.current = ev.type === "keydown";
      }
      if (ev.type !== "keydown") return;
      if (ev.key === "Escape") {
        points([]);
        edit("");
        drag.current = undefined;
        e.setDoc(e.actual.current);
        box(undefined);
        show({});
      }
      if (ev.key === "Enter" && pen.length) finish();
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  });
  useEffect(() => {
    if (tool !== "pen") points([]);
  }, [tool]);
  const pos = (ev: { clientX: number; clientY: number }) => {
    const r = ref.current!.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left - cam.x) / z,
      y: (ev.clientY - r.top - cam.y) / z,
    };
  };
  const hit = (target: EventTarget | null) =>
    by.get(
      (target as Element)?.closest("[data-node]")?.getAttribute("data-node") ||
        ""
    );
  function container(p: Point, exclude: string[] = []) {
    const skip = family(nodes, exclude);
    return (
      nodes
        .filter(
          (v) =>
            !v.hidden &&
            !e.locked(v) &&
            ["frame", "section"].includes(v.kind) &&
            !skip.has(v.id) &&
            inside(world(nodes, v), p)
        )
        .sort((a, b) => a.w * a.h - b.w * b.h)[0]?.id || "root"
    );
  }
  function down(ev: PointerEvent<SVGSVGElement>) {
    if (ev.button === 2) return;
    ev.preventDefault();
    (document.activeElement as HTMLElement)?.blur?.();
    const p = pos(ev),
      el = ev.target as SVGElement,
      data = el.dataset;
    let v = hit(el);
    const start = (mode: string, props: Partial<Drag> = {}) => {
      ev.currentTarget.setPointerCapture(ev.pointerId);
      drag.current = {
        p,
        mode,
        source: e.actual.current,
        keys: e.ids,
        ...props,
      };
    };
    if (ev.button === 1 || pan.current || tool === "hand") return start("pan");
    if (data.guide && !prefs.lockGuides)
      return start("guide", {
        axis: data.guide as "x" | "y",
        index: Number(data.index ?? -1),
      });
    if (data.handle)
      return start(data.handle, {
        index: Number(data.i),
        control: data.control,
      });
    if (tool === "pick") {
      if (v) e.change({ fill: v.fill });
      e.setTool("move");
      return;
    }
    if (tool === "erase" && v && !e.locked(v)) {
      const at = space(nodes, v.parent, p, true),
        r = prefs.eraser / 2;
      boolean(
        [
          v,
          make("ellipse", page.id, at.x - r, at.y - r, { w: 2 * r, h: 2 * r }),
        ],
        "subtract"
      )
        .then((b) =>
          e.change(
            {
              ...b,
              id: v!.id,
              order: v!.order,
              fill: v!.fill,
              points: undefined,
            },
            [v!.id]
          )
        )
        .catch(() => e.notify("Cannot subtract from this path"));
      return;
    }
    if (tool === "erase") return;
    if (tool === "pen") {
      if (pen.length > 2 && Math.hypot(p.x - pen[0].x, p.y - pen[0].y) < 8 / z)
        return finish(true);
      points([...pen, p]);
      start("pen");
      return;
    }
    if (tool === "pencil")
      return start("pencil", { points: [p], node: make("path", page.id) });
    if (tool !== "move") {
      const parent = tool === "section" ? "root" : container(p),
        a = space(nodes, parent, p, true);
      const node = make(tool, page.id, a.x, a.y, { parent });
      if (tool === "text" || tool === "comment") {
        const value = tool === "comment" ? prompt("Leave a comment") : "Text";
        if (value) {
          Object.assign(node, {
            text: value,
            w: tool === "comment" ? 200 : 120,
            h: 36,
            fontSize: 24,
            widthMode: tool === "text" ? "hug" : "fixed",
            heightMode: "hug",
            r: tool === "comment" ? 7 : 0,
          });
          e.add([node]);
          if (tool === "text") edit(node.id);
        }
        return;
      }
      if (tool === "arc") {
        node.alpha = 0;
        node.sw = 5;
      }
      node.order = Math.max(0, ...nodes.map((c) => c.order)) + 1;
      return start("draw", { node });
    }
    if (!v) {
      select([]);
      return start("marquee");
    }
    if (!ev.metaKey && !ev.ctrlKey)
      while (by.get(v.parent)?.kind === "group" && !e.ids.includes(v.id))
        v = by.get(v.parent)!;
    let keys = ev.shiftKey
      ? e.ids.includes(v.id)
        ? e.ids.filter((i) => i !== v!.id)
        : [...e.ids, v.id]
      : e.ids.includes(v.id)
        ? e.ids
        : [v.id];
    if (ev.altKey) {
      const list = e.duplicate(nodes, keys, 0);
      keys = list
        .filter((a) => !list.some((b) => b.id === a.parent))
        .map((a) => a.id);
    }
    select(keys);
    start("move", { keys });
  }
  function move(ev: PointerEvent<SVGSVGElement>) {
    const p = pos(ev),
      d = drag.current;
    cursor.current = p;
    if (e.shared)
      e.connection.current?.point({
        ...p,
        selected: e.ids,
        page: page.id,
        message: chat,
      });
    if (pen.length) tip(p);
    if (!d) {
      const v = ev.altKey && n && hit(ev.target);
      distance(v ? world(nodes, v) : undefined);
      return;
    }
    const dx = p.x - d.p.x,
      dy = p.y - d.p.y;
    const b = {
      x: Math.min(p.x, d.p.x),
      y: Math.min(p.y, d.p.y),
      w: Math.abs(dx) || 0.1,
      h: Math.abs(dy) || 0.1,
    };
    if (d.mode === "pan")
      return e.camera({ ...cam, x: cam.x + dx * z, y: cam.y + dy * z });
    if (d.mode === "marquee") return box(b);
    if (d.mode === "guide" && d.axis) return show({ [d.axis]: p[d.axis] });
    if (d.mode === "pen") {
      if (Math.hypot(dx, dy) > 3 / z)
        points([
          ...pen.slice(0, -1),
          { ...d.p, cx: p.x, cy: p.y, ix: d.p.x - dx, iy: d.p.y - dy },
        ]);
      return;
    }
    if (d.mode === "connect") return tip(p);
    const plainMove =
      d.mode === "move" &&
      d.keys.length === 1 &&
      by.get(d.keys[0])?.parent === "root";
    const temp = plainMove
        ? {
            ...d.source,
            nodes: d.source.nodes.map((v) =>
              d.keys.includes(v.id) ? { ...v } : v
            ),
          }
        : structuredClone(d.source),
      v = d.node;
    if (d.mode === "pencil" && v && d.points) {
      const last = d.points[d.points.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 2 / z) return;
      d.points.push(p);
      d.draft = vector(v, d.points);
      temp.nodes.push(d.draft);
    } else if (d.mode === "draw" && v) {
      const a = space(nodes, v.parent, b, true);
      d.draft = {
        ...v,
        ...b,
        x: a.x,
        y: a.y,
        h: ev.shiftKey ? b.w : b.h,
        ...(v.kind === "line" ? { flipX: dx < 0, flipY: dy < 0 } : {}),
      };
      temp.nodes.push(d.draft);
    } else
      for (const c of temp.nodes)
        if (d.keys.includes(c.id) && !e.locked(c)) {
          const a = space(d.source.nodes, c.parent, d.p, true),
            q = space(d.source.nodes, c.parent, p, true);
          if (d.mode === "move") {
            c.x += q.x - a.x;
            c.y += q.y - a.y;
            if (prefs.snap && !ev.ctrlKey && d.keys.length === 1) {
              const others = temp.nodes.filter(
                (k) =>
                  k.id !== c.id &&
                  k.parent === c.parent &&
                  k.page === page.id &&
                  !k.hidden
              );
              const parent = by.get(c.parent);
              if (parent) others.push({ ...parent, x: 0, y: 0 });
              const hints: Partial<Point> = {};
              for (const axis of ["x", "y"] as const) {
                const dim = axis === "x" ? "w" : "h",
                  targets = others.flatMap((k) => [
                    k[axis],
                    k[axis] + k[dim] / 2,
                    k[axis] + k[dim],
                  ]);
                if (!parent && prefs.guides)
                  targets.push(
                    ...page.guides
                      .filter((g) => g.axis === axis)
                      .map((g) => g.pos)
                  );
                const step =
                  prefs.grid ||
                  parent?.grids?.find((g) => g.type === "square")?.step;
                if (step) targets.push(Math.round(c[axis] / step) * step);
                const result = snap(
                  c[axis],
                  c[dim],
                  targets,
                  prefs.threshold / z
                );
                c[axis] = result.value;
                if (result.line !== undefined)
                  hints[axis] = space(nodes, c.parent, {
                    x: result.line,
                    y: result.line,
                  })[axis];
              }
              show(hints);
            }
            if (prefs.pixel) {
              c.x = Math.round(c.x);
              c.y = Math.round(c.y);
            }
          } else if (d.mode === "resize") {
            const left = d.index === 0 || d.index === 3,
              top = d.index === 0 || d.index === 1;
            const w = Math.max(1, c.w + (q.x - a.x) * (left ? -1 : 1)),
              h =
                ev.shiftKey || prefs.aspect
                  ? (w * c.h) / c.w
                  : Math.max(1, c.h + (q.y - a.y) * (top ? -1 : 1));
            if (left) c.x += c.w - w;
            if (top) c.y += c.h - h;
            c.w = w;
            c.h = h;
            c.widthMode = "fixed";
            c.heightMode = "fixed";
          } else if (d.mode === "rotate")
            c.angle = Math.round(
              90 +
                (Math.atan2(q.y - c.y - c.h / 2, q.x - c.x - c.w / 2) * 180) /
                  Math.PI
            );
          else if (d.mode === "radius") {
            c.r = Math.max(0, Math.min(c.w / 2, c.h / 2, q.x - c.x));
            delete c.corners;
          } else if (d.mode === "gap")
            c.gap = Math.max(
              0,
              (c.gap || 0) + (c.layout === "horizontal" ? dx : dy)
            );
          else if (d.mode === "stop" && c.stops) {
            const pt = space(nodes, c.id, p, true),
              s = c.stops[d.index!];
            s.x = pt.x / c.w;
            s.y = pt.y / c.h;
            s.at = Math.min(1, Math.max(0, s.x));
          } else if (d.mode === "anchor" && c.points) {
            const pt = space(nodes, c.id, p, true),
              s = c.points[d.index!],
              x = (pt.x * (c.vw || c.w)) / c.w,
              y = (pt.y * (c.vh || c.h)) / c.h;
            if (d.control === "in") {
              s.ix = x;
              s.iy = y;
              if (!ev.altKey) {
                s.cx = 2 * s.x - x;
                s.cy = 2 * s.y - y;
              }
            } else if (d.control === "out") {
              s.cx = x;
              s.cy = y;
              if (!ev.altKey) {
                s.ix = 2 * s.x - x;
                s.iy = 2 * s.y - y;
              }
            } else Object.assign(s, { x, y });
          }
        }
    e.setDoc(plainMove ? temp : layout(temp, d.source));
  }
  function up(ev: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d) return;
    drag.current = undefined;
    show({});
    box(undefined);
    const p = pos(ev);
    if (d.mode === "guide" && d.axis) {
      const axis = d.axis;
      e.edit((a) => {
        const list = a.pages.find((q) => q.id === page.id)!.guides;
        if (d.index! >= 0) list.splice(d.index!, 1);
        if (p.x > view.x + 16 / z && p.y > view.y + 16 / z)
          list.push({ axis, pos: p[axis] });
      });
      return;
    }
    if (d.mode === "marquee") {
      if (marquee)
        select(
          nodes
            .filter(
              (v) =>
                !e.locked(v) &&
                !v.hidden &&
                inside(marquee, world(nodes, v)) &&
                inside(marquee, {
                  x: world(nodes, v).x + v.w,
                  y: world(nodes, v).y + v.h,
                })
            )
            .map((v) => v.id)
        );
      return;
    }
    if (d.mode === "connect") {
      tip(undefined);
      const target = container(p);
      if (target !== "root") e.change({ target, action: "go" });
      return;
    }
    if (["pan", "pen"].includes(d.mode)) return;
    // A new layer is independent of other edits made while the pointer was down.
    // Append just this draft to the latest document, never the stale preview.
    if (d.node) {
      const layer = d.draft || (d.mode === "draw" ? d.node : undefined);
      if (!layer) return;
      const current = e.actual.current;
      if (
        !current.pages.some((v) => v.id === layer.page) ||
        (layer.parent !== "root" &&
          !current.nodes.some(
            (v) => v.id === layer.parent && v.page === layer.page && !v.locked
          ))
      ) {
        e.setDoc(current);
        return e.notify("The destination changed. Draw in another frame.");
      }
      return e.add([layer]);
    }
    if (doc === d.source) return;
    if (d.source !== e.actual.current) {
      e.setDoc(e.actual.current);
      return e.notify("Design changed remotely. Retry the drag.");
    }
    const temp = structuredClone(doc);
    if (d.mode === "move" && Math.hypot(p.x - d.p.x, p.y - d.p.y) > 4 / z) {
      for (const v of temp.nodes.filter((v) => d.keys.includes(v.id))) {
        if (
          !["section", "frame"].includes(v.kind) &&
          by.get(v.parent)?.kind !== "group" &&
          !by.get(v.parent)?.layout?.match(/vertical|horizontal/)
        ) {
          const parent = container(p, d.keys);
          if (parent !== v.parent) moveInto(temp.nodes, v, parent);
        }
      }
    }
    e.commit(layout(temp));
  }
  const b = n && world(nodes, n),
    field = editing && by.get(editing),
    unit = 10 ** Math.ceil(Math.log10(45 / z));
  const grid =
    prefs.grid || (z >= 10 ? 1 : Math.pow(2, Math.ceil(Math.log2(15 / z))));
  const roots = nodes.filter((v) => v.parent === "root"),
    map = bounds([...roots, view]);
  const line = (a: Partial<Point>, color: string) => (
    <g stroke={color} strokeWidth={1 / z} pointerEvents='none'>
      {a.x != null && (
        <line x1={a.x} x2={a.x} y1={view.y} y2={view.y + view.h} />
      )}
      {a.y != null && (
        <line y1={a.y} y2={a.y} x1={view.x} x2={view.x + view.w} />
      )}
    </g>
  );
  return (
    <main
      className='surface'
      style={{
        backgroundSize: grid * z + "px " + grid * z + "px",
        backgroundPosition:
          cam.x - (grid * z) / 2 + "px " + (cam.y - (grid * z) / 2) + "px",
      }}
    >
      <svg
        ref={ref}
        className='board'
        aria-label='Drawing canvas'
        style={{
          cursor:
            tool === "hand"
              ? "grab"
              : tool === "move"
                ? "default"
                : "crosshair",
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = undefined;
          e.setDoc(e.actual.current);
        }}
        onDoubleClick={(ev) => {
          const v = hit(ev.target);
          if (tool === "pen") finish();
          else if (v) {
            select([v.id]);
            if (v.kind === "text" || v.kind === "comment") edit(v.id);
          }
        }}
        onContextMenu={(ev) => {
          ev.preventDefault();
          const v = hit(ev.target);
          if (v && !e.ids.includes(v.id)) select([v.id]);
          menu(ev.clientX, ev.clientY);
        }}
      >
        <g
          transform={"translate(" + cam.x + " " + cam.y + ") scale(" + z + ")"}
        >
          <Scene nodes={nodes} edit zoom={z} view={view} />
          {prefs.guides &&
            page.guides.map((g, i) => (
              <g key={i}>
                {line({ [g.axis]: g.pos }, "#27bafa")}
                <rect
                  data-guide={g.axis}
                  data-index={i}
                  fill='transparent'
                  pointerEvents={prefs.lockGuides ? "none" : "auto"}
                  x={g.axis === "x" ? g.pos - 3 / z : view.x}
                  y={g.axis === "y" ? g.pos - 3 / z : view.y}
                  width={g.axis === "x" ? 6 / z : view.w}
                  height={g.axis === "y" ? 6 / z : view.h}
                />
              </g>
            ))}
          {line(guides, "#ff639a")}
          {marquee && (
            <rect
              x={marquee.x}
              y={marquee.y}
              width={marquee.w}
              height={marquee.h}
              fill='#8777ff33'
              stroke='#978aff'
              strokeWidth={1 / z}
            />
          )}
          {pen.length > 0 && (
            <g pointerEvents='none'>
              <path
                d={path(end ? [...pen, end] : pen)}
                fill='none'
                stroke='#8e7fff'
                strokeWidth={2 / z}
              />
              {pen.map((a, i) => (
                <circle key={i} cx={a.x} cy={a.y} r={4 / z} fill='white' />
              ))}
            </g>
          )}
          {selected.map((v) => {
            const r = world(nodes, v);
            return (
              <rect
                key={v.id}
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                stroke='#9784ff'
                strokeWidth={1.4 / z}
                fill='none'
                pointerEvents='none'
              />
            );
          })}
          {b && selected.length === 1 && !e.locked(n) && (
            <g fill='white' stroke='#8c75ff' strokeWidth={1.5 / z}>
              {[
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 1],
              ].map(([x, y], i) => (
                <rect
                  data-handle='resize'
                  key={i}
                  data-i={i}
                  x={b.x + b.w * x - 4 / z}
                  y={b.y + b.h * y - 4 / z}
                  width={8 / z}
                  height={8 / z}
                  style={{ cursor: i % 2 ? "nesw-resize" : "nwse-resize" }}
                />
              ))}
              <circle
                data-handle='rotate'
                cx={b.x + b.w / 2}
                cy={b.y - 18 / z}
                r={4 / z}
                style={{ cursor: "grab" }}
              />
              {["frame", "rect"].includes(n.kind) && (
                <circle
                  data-handle='radius'
                  cx={b.x + Math.max(12 / z, n.r)}
                  cy={b.y + 12 / z}
                  r={4 / z}
                />
              )}
              {n.layout && n.layout !== "free" && (
                <circle
                  data-handle='gap'
                  cx={b.x + b.w / 2}
                  cy={b.y + b.h / 2}
                  fill='#fc71bc'
                  r={6 / z}
                />
              )}
              {e.tab === "Prototype" && (
                <circle
                  data-handle='connect'
                  cx={b.x + b.w + 9 / z}
                  cy={b.y + b.h / 2}
                  r={7 / z}
                  fill='#958aff'
                />
              )}
              <text
                x={b.x + b.w / 2}
                y={b.y + b.h + 18 / z}
                stroke='none'
                fill='#998cff'
                fontSize={11 / z}
                textAnchor='middle'
              >
                {Math.round(b.w)} × {Math.round(b.h)}
              </text>
              {n.stops &&
                n.gradient !== "solid" &&
                n.stops.map((s, i) => (
                  <circle
                    key={i}
                    data-handle='stop'
                    data-i={i}
                    cx={b.x + b.w * (n.gradient === "mesh" ? s.x : s.at)}
                    cy={b.y + b.h * (n.gradient === "mesh" ? s.y : 0.5)}
                    fill={s.color}
                    r={6 / z}
                  />
                ))}
              {n.points &&
                n.points.length < 300 &&
                n.points.map((a, i) => {
                  const pt = (x: number, y: number) =>
                      space(nodes, n.id, {
                        x: (x * n.w) / (n.vw || n.w),
                        y: (y * n.h) / (n.vh || n.h),
                      }),
                    q = pt(a.x, a.y);
                  return (
                    <g key={i}>
                      {[
                        ["in", a.ix, a.iy],
                        ["out", a.cx, a.cy],
                      ].map(([control, x, y]) => {
                        if (typeof x !== "number" || typeof y !== "number")
                          return null;
                        const c = pt(x, y);
                        return (
                          <g key={control}>
                            <line x1={q.x} y1={q.y} x2={c.x} y2={c.y} />
                            <circle
                              cx={c.x}
                              cy={c.y}
                              data-handle='anchor'
                              data-control={control}
                              data-i={i}
                              r={4 / z}
                            />
                          </g>
                        );
                      })}
                      <circle
                        data-handle='anchor'
                        data-i={i}
                        cx={q.x}
                        cy={q.y}
                        r={4 / z}
                      />
                    </g>
                  );
                })}
            </g>
          )}
          {b && measure && (
            <g fill='#ff6995' pointerEvents='none'>
              <path
                d={"M" + b.x + " " + b.y + "H" + measure.x + "V" + measure.y}
                stroke='#ff6995'
                strokeWidth={1 / z}
                fill='none'
              />
              <text x={measure.x} y={measure.y - 5 / z} fontSize={12 / z}>
                Δ {Math.round(measure.x - b.x)}, {Math.round(measure.y - b.y)}
              </text>
            </g>
          )}
          {e.tab === "Prototype" &&
            nodes.map((v) => {
              const t = by.get(v.target || ""),
                a = world(nodes, v),
                p = t ? world(nodes, t) : v === n ? end : null;
              return (
                p && (
                  <path
                    key={v.id}
                    d={
                      "M" +
                      (a.x + a.w) +
                      " " +
                      (a.y + a.h / 2) +
                      "L" +
                      p.x +
                      " " +
                      p.y +
                      "l" +
                      -6 / z +
                      " " +
                      -5 / z +
                      "m" +
                      6 / z +
                      " " +
                      5 / z +
                      "l" +
                      -6 / z +
                      " " +
                      5 / z
                    }
                    fill='none'
                    stroke='#9383ff'
                    strokeWidth={2 / z}
                    pointerEvents='none'
                  />
                )
              );
            })}
          {e.peers
            .filter((v) => v.page === page.id)
            .map((p, i) => (
              <g key={i} pointerEvents='none' fill='#f89464'>
                {p.selected.map((id) => {
                  const node = by.get(id);
                  if (!node) return null;
                  const b = world(nodes, node);
                  return (
                    <rect
                      key={id}
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      stroke='#f89464'
                      fill='none'
                      strokeWidth={1 / z}
                    />
                  );
                })}
                <circle cx={p.x} cy={p.y} r={5 / z} />
                <text x={p.x + 8 / z} y={p.y} fontSize={14 / z}>
                  {p.message || "Guest " + (i + 1)}
                </text>
              </g>
            ))}
        </g>
        {prefs.rulers &&
          (["x", "y"] as const).map((axis) => (
            <g key={axis}>
              <rect
                data-guide={axis === "x" ? "y" : "x"}
                width={axis === "x" ? "100%" : 17}
                height={axis === "x" ? 17 : "100%"}
                fill='#26272c'
              />
              {Array.from(
                {
                  length:
                    Math.ceil((axis === "x" ? view.w : view.h) / unit) + 1,
                },
                (_, i) => {
                  const v = (Math.ceil(view[axis] / unit) + i) * unit;
                  return (
                    <text
                      key={i}
                      transform={
                        "translate(" +
                        (axis === "x" ? v * z + cam.x : 5) +
                        " " +
                        (axis === "y" ? v * z + cam.y : 12) +
                        ") rotate(" +
                        (axis === "x" ? 0 : -90) +
                        ")"
                      }
                      fontSize={10}
                      fill='#999'
                      pointerEvents='none'
                    >
                      {v}
                    </text>
                  );
                }
              )}
            </g>
          ))}
      </svg>
      {field && b && (
        <textarea
          className='inline-text'
          autoFocus
          onFocus={(ev) => ev.target.select()}
          style={{
            left: b.x * z + cam.x,
            top: b.y * z + cam.y,
            width: Math.max(160, b.w * z + 20),
            fontSize: (field.fontSize || 16) * z,
          }}
          defaultValue={field.text}
          onKeyDown={(ev) => {
            if ((ev.key === "Enter" && !ev.shiftKey) || ev.key === "Escape")
              ev.currentTarget.blur();
          }}
          onBlur={(ev) => {
            e.change({ text: ev.target.value }, [field.id]);
            edit("");
          }}
        />
      )}
      {prefs.mini && (
        <svg
          className='mini'
          viewBox={[map.x, map.y, map.w, map.h].join(" ")}
          onPointerDown={(ev) =>
            ev.currentTarget.setPointerCapture(ev.pointerId)
          }
          onPointerMove={(ev) => {
            if (ev.buttons) {
              const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
                ev.currentTarget.getScreenCTM()!.inverse()
              );
              e.camera({ z, x: size.w / 2 - p.x * z, y: size.h / 2 - p.y * z });
            }
          }}
          onClick={(ev) => {
            const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
              ev.currentTarget.getScreenCTM()!.inverse()
            );
            e.camera({ z, x: size.w / 2 - p.x * z, y: size.h / 2 - p.y * z });
          }}
        >
          {roots.map((v) => (
            <rect
              key={v.id}
              x={v.x}
              y={v.y}
              width={v.w}
              height={v.h}
              fill={v.fill}
            />
          ))}
          <rect
            x={view.x}
            y={view.y}
            width={view.w}
            height={view.h}
            fill='#9384ff35'
            stroke='#9584ff'
            strokeWidth={map.w / 100}
          />
        </svg>
      )}
      {e.shared && e.panel === "Chat" && (
        <input
          className='chat'
          autoFocus
          placeholder='Cursor chat'
          value={chat}
          onChange={(ev) => {
            say(ev.target.value);
            e.connection.current?.point({
              ...cursor.current,
              page: page.id,
              message: ev.target.value,
              selected: e.ids,
            });
          }}
          onKeyDown={(ev) => {
            if (ev.key === "Enter" || ev.key === "Escape") {
              e.open("");
              say("");
            }
          }}
        />
      )}
      {!e.focus && (
        <div className='zoom dock'>
          <button title='Minimap' onClick={() => e.pref({ mini: !prefs.mini })}>
            <MapIcon />
          </button>
          <button title='Zoom out' onClick={() => e.zoom(z / 1.25)}>
            <Minus />
          </button>
          <input
            aria-label='Zoom percentage'
            key={z}
            defaultValue={Math.round(z * 100) + "%"}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") ev.currentTarget.blur();
            }}
            onBlur={(ev) => e.zoom(parseFloat(ev.target.value) / 100 || 1)}
          />
          <button title='Zoom in' onClick={() => e.zoom(z * 1.25)}>
            <Plus />
          </button>
          <button title='Fit page' onClick={() => e.fit()}>
            <Scan />
          </button>
          <button title='Focus · Tab' onClick={() => e.setFocus(true)}>
            <Maximize />
          </button>
        </div>
      )}
    </main>
  );
}
