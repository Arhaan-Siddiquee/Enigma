import { blank, type Doc, type N, parse } from "./model";
export type Change = { key: string; from?: string; to?: string };
export function records(d: Doc) {
  const { nodes, ...head } = d;
  return new Map<string, string>([
    ["@", JSON.stringify(head)],
    ...nodes.map(
      (n) =>
        [
          n.id,
          JSON.stringify(
            Object.fromEntries(
              Object.entries(n).sort(([a], [b]) => a.localeCompare(b))
            )
          ),
        ] as [string, string]
    ),
  ]);
}
export function diff(a: Doc, b: Doc) {
  const x = records(a),
    y = records(b);
  return [...new Set([...x.keys(), ...y.keys()])]
    .filter((k) => x.get(k) !== y.get(k))
    .map((key) => ({ key, from: x.get(key), to: y.get(key) }));
}
function decode(m: Map<string, string>) {
  const { nodes, ...head } = blank();
  for (const [k, v] of m)
    if (k !== "@") {
      const n: N = JSON.parse(v);
      if (n.id !== k) throw Error("Bad key");
      nodes.push(n);
    }
  return parse({ ...JSON.parse(m.get("@") || JSON.stringify(head)), nodes });
}
export function patch(d: Doc, changes: Change[], force = false) {
  const m = records(d);
  for (const c of changes)
    if (force || m.get(c.key) === c.from) {
      if (c.to) m.set(c.key, c.to);
      else m.delete(c.key);
    }
  return decode(m);
}
export function reverse(changes: Change[]) {
  return changes.map((c) => ({ key: c.key, from: c.to, to: c.from }));
}
export function conflicts(base: Doc, branch: Doc, current: Doc) {
  const m = records(current);
  return diff(base, branch)
    .filter((c) => m.get(c.key) !== c.to)
    .map((c) => ({ ...c, conflict: m.get(c.key) !== c.from }));
}
