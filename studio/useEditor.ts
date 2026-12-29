import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  Doc,
  N,
  Point,
  blank,
  parse,
  make,
  bounds,
  children,
  cloneNodes,
  family,
  moveInto,
  world,
} from "./model";
import { layout } from "./layout";
import {
  Change,
  Peer,
  connect,
  diff,
  patch,
  reverse,
  remember,
  Snapshot,
  read,
  write,
} from "./storage";
import type { Role } from "./cloud";
import { clamp } from "./geometry";
export type Tool =
  | N["kind"]
  | "move"
  | "hand"
  | "pen"
  | "pencil"
  | "pick"
  | "erase";
export type Camera = { x: number; y: number; z: number };
export function useEditor() {
  const query = new URLSearchParams(location.search),
    param = query.get("doc") || "";
  const id =
    /^(?:local-[\w-]{1,70}|cloud-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(
      param
    )
      ? param
      : "local-workspace";
  const shared = id.startsWith("cloud-");
  const [role, setRole] = useState<Role | null>(null);
  const [doc, setDoc] = useState(blank),
    actual = useRef(doc),
    [ready, setReady] = useState(false),
    [status, setStatus] = useState("Opening…"),
    [peers, setPeers] = useState<Peer[]>([]);
  const [current, pageTo] = useState(query.get("page") || "first"),
    [ids, select] = useState<string[]>([]),
    [tool, setTool] = useState<Tool>("move"),
    [panel, open] = useState(
      query.has("play")
        ? "Present"
        : query.has("account")
          ? "Account"
          : query.has("share")
            ? "Share"
            : ""
    ),
    [tab, setTab] = useState("Design"),
    [left, setLeft] = useState("Layers"),
    [focus, setFocus] = useState(false);
  const [cam, camera] = useState<Camera>(
      () =>
        JSON.parse(
          sessionStorage.getItem("view:" + id + ":" + current) || "null"
        ) || { x: 60, y: 60, z: 1 }
    ),
    cameras = useRef(new Map<string, Camera>()),
    [size, resize] = useState({ w: 900, h: 740 });
  const [message, notify] = useState(""),
    connection = useRef<ReturnType<typeof connect>>(),
    [snapshots, versions] = useState<Snapshot[]>([]),
    lastSave = useRef(0);
  const past = useRef<Change[][]>([]),
    future = useRef<Change[][]>([]),
    clipboard = useRef<N[]>([]),
    style = useRef<Partial<N>>({});
  const [prefs, setPrefs] = useState(() => ({
    theme: "dark",
    snap: true,
    threshold: 6,
    pixel: false,
    grid: 0,
    rulers: false,
    guides: true,
    lockGuides: false,
    mini: false,
    aspect: false,
    min: 0.02,
    max: 40,
    eraser: 24,
    lw: 244,
    rw: 286,
    left: innerWidth > 960,
    right: innerWidth > 960,
    keys: {} as Record<string, string>,
    ...(JSON.parse(localStorage.getItem("studio-prefs") || "{}") as Record<
      string,
      never
    >),
  }));
  const pref = (p: Partial<typeof prefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    localStorage.setItem("studio-prefs", JSON.stringify(next));
  };
  const page = doc.pages.find((p) => p.id === current) || doc.pages[0];
  useEffect(() => {
    sessionStorage.setItem("view:" + id + ":" + current, JSON.stringify(cam));
  }, [id, current, cam]);
  const nodes = useMemo(
    () => doc.nodes.filter((n) => n.page === page.id),
    [doc, page.id]
  );
  const by = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const selected = ids.map((i) => by.get(i)).filter((n): n is N => !!n),
    n = selected[0];
  const locked = (node: N) => {
    let p: N | undefined = node;
    while (p) {
      if (p.locked) return true;
      p = by.get(p.parent);
    }
    return false;
  };
  const receive = useCallback((d: Doc) => {
    actual.current = d;
    setDoc(d);
    setReady(true);
  }, []);
  useEffect(() => {
    const link = connect(
      id,
      receive,
      setStatus,
      setPeers,
      (next) => {
        setRole(next);
        if (!next || next === "viewer") {
          past.current = [];
          future.current = [];
          select([]);
          versions([]);
          if (!next) {
            actual.current = blank();
            setDoc(actual.current);
            setReady(false);
            open("");
          }
        }
      },
      notify
    );
    connection.current = link;
    if (!shared)
      read<Snapshot[]>("history:" + id)
        .then((s) => versions(s || []))
        .catch(() => notify("Cannot access version history"));
    return () => link.close();
  }, [id, receive, shared]);
  useEffect(() => {
    if (ready && !shared) remember({ id, name: doc.name });
  }, [id, doc.name, ready, shared]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 3000);
      return () => clearTimeout(t);
    }
  }, [message]);
  const checkpoint = (label: string, d = actual.current, branch = false) => {
    const next = [
      { label, time: Date.now(), doc: d, branch, base: branch ? d : undefined },
      ...snapshots,
    ].slice(0, 30);
    versions(next);
    if (!shared)
      write("history:" + id, next).catch(() =>
        notify("Version could not be saved")
      );
  };
  function commit(next: Doc, record = true) {
    if (!ready || (shared && role !== "owner" && role !== "editor")) return;
    const before = actual.current;
    try {
      const clean = parse(next),
        changes = diff(before, clean);
      if (!changes.length) {
        setDoc(before);
        return;
      }
      if (shared && new Blob([JSON.stringify(clean)]).size > 3000000)
        throw Error("Cloud files are limited to 3 MB. Reduce the image size.");
      if (record) {
        past.current = [...past.current.slice(-79), changes];
        future.current = [];
      }
      if (Date.now() - lastSave.current > 120000 && before.nodes.length) {
        checkpoint("Autosave", before);
        lastSave.current = Date.now();
      }
      receive(clean);
      connection.current?.save(clean, changes);
    } catch (err) {
      setDoc(before);
      notify(
        err instanceof Error ? err.message.slice(0, 140) : "Invalid operation"
      );
    }
  }
  function edit(fn: (d: Doc) => void) {
    const src = actual.current,
      d = structuredClone(src);
    fn(d);
    commit(layout(d, src));
  }
  function undo(redo = false) {
    const from = redo ? future : past,
      to = redo ? past : future;
    const item = from.current.pop();
    if (!item) return;
    try {
      const cur = actual.current,
        next = patch(cur, reverse(item)),
        applied = diff(cur, next);
      if (applied.length) to.current.push(applied);
      if (applied.length < item.length)
        notify("Kept newer collaborative changes");
      commit(next, false);
    } catch {
      from.current.push(item);
      notify("Conflicting hierarchy. Undo skipped.");
    }
  }
  function change(p: Partial<N>, targets = ids) {
    edit((d) =>
      d.nodes.forEach((v) => {
        if (
          targets.includes(v.id) &&
          (!locked(v) || "locked" in p || "hidden" in p)
        ) {
          Object.assign(v, p);
          if (v.instance)
            v.overrides = Array.from(
              new Set([...(v.overrides || []), ...Object.keys(p)])
            );
        }
      })
    );
  }
  const center = {
    x: (size.w / 2 - cam.x) / cam.z,
    y: (size.h / 2 - cam.y) / cam.z,
  };
  function add(list: N[], choose = true) {
    if (!list.length) return;
    edit((d) => {
      let order = Math.max(0, ...d.nodes.map((v) => v.order));
      for (const v of list) d.nodes.push({ ...v, order: ++order });
    });
    if (choose)
      select(
        list
          .filter((v) => !list.some((k) => k.id === v.parent))
          .map((v) => v.id)
      );
    setTool("move");
  }
  function create(kind: N["kind"], props: Partial<N> = {}, at = center) {
    const v = make(kind, page.id, 0, 0, props);
    v.x = at.x - v.w / 2;
    v.y = at.y - v.h / 2;
    add([v]);
    return v;
  }
  function remove() {
    const s = family(
      nodes,
      selected.filter((v) => !locked(v)).map((v) => v.id)
    );
    edit((d) => {
      d.nodes = d.nodes.filter((v) => !s.has(v.id));
    });
    select([]);
  }
  function group(kind: N["kind"] = "group", auto = false) {
    if (!n || selected.some((v) => v.parent !== n.parent || locked(v)))
      return notify("Select unlocked siblings");
    const box = bounds(selected),
      g = make(kind, page.id, box.x, box.y, {
        ...box,
        parent: n.parent,
        order: n.order,
        alpha: 0,
        layout: auto ? "horizontal" : "free",
        widthMode: auto ? "hug" : "fixed",
        heightMode: auto ? "hug" : "fixed",
        gap: 12,
      });
    edit((d) => {
      d.nodes.push(g);
      d.nodes.forEach((c) => {
        if (ids.includes(c.id)) {
          c.parent = g.id;
          c.x -= box.x;
          c.y -= box.y;
        }
      });
    });
    select([g.id]);
  }
  function ungroup() {
    if (!n || locked(n) || !["frame", "section", "group"].includes(n.kind))
      return;
    const kids = children(nodes, n.id);
    edit((d) => {
      for (const c of children(d.nodes, n.id)) moveInto(d.nodes, c, n.parent);
      d.nodes = d.nodes.filter((c) => c.id !== n.id);
    });
    select(kids.map((c) => c.id));
  }
  function duplicate(list = nodes, keys = ids, delta = 20) {
    const copy = cloneNodes(list, keys, delta, page.id);
    for (const v of copy)
      if (!by.has(v.parent) && !copy.some((c) => c.id === v.parent))
        v.parent = "root";
    add(copy);
    return copy;
  }
  function instance(main: N, at?: Point) {
    const source = doc.nodes.filter((v) => v.page === main.page),
      descendants = family(source, [main.id]),
      base = source.filter((v) => descendants.has(v.id));
    const copies = cloneNodes(base, [main.id], 0, page.id);
    for (const [i, v] of copies.entries()) {
      v.instance = base[i].id;
      v.main = false;
      v.overrides = [];
      if (base[i] === main) {
        const pos = world(source, main);
        v.parent = "root";
        v.name = main.name + " instance";
        v.x =
          at?.x ??
          pos.x +
            (pos.w + 32) *
              (1 + nodes.filter((x) => x.instance === main.id).length);
        v.y = at?.y ?? pos.y;
      }
    }
    add(copies);
  }
  function align(axis: "x" | "y", ratio: number) {
    if (!n) return;
    const dim = axis === "x" ? "w" : "h",
      parent = by.get(n.parent),
      box =
        selected.length === 1 && parent
          ? { ...parent, x: 0, y: 0 }
          : bounds(selected);
    const sorted = [...selected].sort((a, b) => a[axis] - b[axis]);
    let pos = box[axis];
    const gap =
      (box[dim] - selected.reduce((a, c) => a + c[dim], 0)) /
      Math.max(1, selected.length - 1);
    edit((d) => {
      for (const v of sorted) {
        const c = d.nodes.find((o) => o.id === v.id)!;
        if (!locked(v))
          c[axis] = ratio < 0 ? pos : box[axis] + (box[dim] - c[dim]) * ratio;
        pos += v[dim] + gap;
      }
    });
  }
  function zoom(z: number, p = { x: size.w / 2, y: size.h / 2 }) {
    z = clamp(z, prefs.min, prefs.max);
    camera({
      x: p.x - ((p.x - cam.x) * z) / cam.z,
      y: p.y - ((p.y - cam.y) * z) / cam.z,
      z,
    });
  }
  function fit(list = nodes.filter((v) => v.parent === "root" && !v.hidden)) {
    if (!list.length) return camera({ x: 60, y: 60, z: 1 });
    const b = bounds(list.map((v) => world(nodes, v))),
      z = clamp(
        Math.min((size.w - 120) / b.w, (size.h - 140) / b.h),
        prefs.min,
        4
      );
    camera({
      z,
      x: size.w / 2 - (b.x + b.w / 2) * z,
      y: size.h / 2 - (b.y + b.h / 2) * z - 12,
    });
  }
  function go(p: string) {
    cameras.current.set(page.id, cam);
    pageTo(p);
    select([]);
    camera(cameras.current.get(p) || { x: 60, y: 60, z: 1 });
  }
  function rename() {
    const name = prompt("Layer name", n?.name);
    if (name)
      edit((d) => {
        for (const c of d.nodes)
          if (ids.includes(c.id))
            c.name =
              name + (ids.length > 1 ? " " + (ids.indexOf(c.id) + 1) : "");
      });
  }
  function copy() {
    const s = family(nodes, ids);
    clipboard.current = nodes.filter((v) => s.has(v.id));
  }
  function paste(delta = 20) {
    const list = clipboard.current;
    duplicate(
      list,
      list.map((v) => v.id),
      delta
    );
  }
  function copyStyle() {
    if (n) {
      const {
        fill,
        alpha,
        stroke,
        sw,
        opacity,
        r,
        shadows,
        gradient,
        stops,
        font,
        fontSize,
      } = n;
      style.current = {
        fill,
        alpha,
        stroke,
        sw,
        opacity,
        r,
        shadows,
        gradient,
        stops,
        font,
        fontSize,
      };
    }
  }
  return {
    doc,
    setDoc,
    actual,
    status,
    peers,
    id,
    shared,
    role,
    connection,
    ready,
    page,
    go,
    nodes,
    by,
    selected,
    ids,
    select,
    n,
    locked,
    tool,
    setTool,
    panel,
    open,
    tab,
    setTab,
    left,
    setLeft,
    focus,
    setFocus,
    cam,
    camera,
    size,
    resize,
    prefs,
    pref,
    message,
    notify,
    commit,
    edit,
    change,
    center,
    add,
    create,
    remove,
    group,
    ungroup,
    duplicate,
    instance,
    align,
    zoom,
    fit,
    rename,
    copy,
    paste,
    copyStyle,
    pasteStyle: () => change(style.current),
    undo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    checkpoint,
    snapshots,
    versions,
  };
}
export type Editor = ReturnType<typeof useEditor>;
