import { type Doc, type N, tree, uid } from "./model";
import { spring } from "./animation";

// Mirror child records, preserving instance IDs and per-property overrides.
export function syncInstances(d: Doc, before?: Doc) {
  const map = tree(d.nodes),
    by = new Map(d.nodes.map((v) => [v.id, v])),
    old = new Map(before?.nodes.map((v) => [v.id, v]));
  const removed = new Set<string>(),
    done = new Set<string>();
  function drop(n: N) {
    if (removed.has(n.id)) return;
    removed.add(n.id);
    for (const c of map.get(n.id) || []) drop(c);
  }
  function sync(n: N, stack: Set<string>) {
    if (
      !n.instance ||
      done.has(n.id) ||
      stack.has(n.instance) ||
      stack.size >= 64
    )
      return;
    const source = by.get(n.instance);
    if (!source || source === n) return;
    done.add(n.id);
    const path = new Set(stack).add(n.id);
    sync(source, path);
    if (!source.main && !source.instance && !stack.size) return;
    const current = map.get(n.id) || [],
      originals = (map.get(source.id) || []).filter(
        (c) => !removed.has(c.id) && !path.has(c.id)
      );
    const wanted = new Set(originals.map((c) => c.id));
    for (const child of current)
      if (
        child.instance &&
        !wanted.has(child.instance) &&
        (old.get(child.instance)?.parent === old.get(n.id)?.instance ||
          old.get(n.id)?.instance !== n.instance)
      )
        drop(child);
    const linked = new Map(current.map((c) => [c.instance, c]));
    for (const c of originals) {
      if (d.nodes.length >= 12000) break;
      let child = linked.get(c.id);
      if (!child) {
        child = {
          ...c,
          id: uid(),
          parent: n.id,
          page: n.page,
          main: false,
          instance: c.id,
          overrides: [],
        };
        d.nodes.push(child);
        current.push(child);
        by.set(child.id, child);
        map.set(n.id, current);
      }
      for (const k of ["x", "y", "order"] as const)
        if (!child.overrides?.includes(k)) child[k] = c[k];
      sync(child, path);
    }
  }
  for (const n of [...d.nodes])
    if (n.instance && by.get(n.instance)?.main) sync(n, new Set());
  if (removed.size) d.nodes = d.nodes.filter((n) => !removed.has(n.id));
}

export function simulate(
  nodes: N[],
  floor: number,
  gravity: number,
  restitution: number,
  velocity: number,
  elastic: boolean
) {
  const bodies = nodes.map((n) => ({
    n,
    x: n.x,
    y: n.y,
    vx: velocity,
    vy: 0,
    keys: [] as NonNullable<N["keys"]>,
  }));
  for (let frame = 0; frame <= 150; frame++) {
    for (const b of bodies) {
      const { n } = b;
      if (frame) {
        if (elastic)
          b.y =
            n.y +
            (floor - n.h - n.y) *
              spring(frame / 60, 1, 85, Math.max(1, 22 * (1 - restitution)));
        else {
          b.vy += gravity / 60;
          b.y += b.vy / 60;
          if (b.y + n.h >= floor) {
            b.y = floor - n.h;
            b.vy = -Math.abs(b.vy) * restitution;
          }
        }
        b.x += b.vx / 60;
        b.vx *= 0.991;
      }
    }
    if (!elastic)
      for (const [i, a] of bodies.entries())
        for (const b of bodies.slice(i + 1)) {
          const upper = a.y < b.y ? a : b,
            lower = a.y < b.y ? b : a;
          if (
            upper.x + upper.n.w <= lower.x ||
            lower.x + lower.n.w <= upper.x ||
            upper.y + upper.n.h <= lower.y ||
            upper.vy <= lower.vy
          )
            continue;
          upper.y = lower.y - upper.n.h;
          const impulse = ((upper.vy - lower.vy) * (1 + restitution)) / 2;
          upper.vy -= impulse;
          lower.vy += impulse;
        }
    if (frame % 2 === 0)
      for (const { n, x, y, keys } of bodies) {
        const { w, h, angle, opacity, r, fill } = n;
        keys.push({
          time: Math.round((frame * 1000) / 60),
          x,
          y,
          w,
          h,
          angle,
          opacity,
          r,
          fill,
        });
      }
  }
  return bodies;
}
