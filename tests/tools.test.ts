import { test } from "node:test";
import assert from "node:assert/strict";
import { blank, make, parse } from "../studio/model";
import { layout } from "../studio/layout";
import { simulate } from "../studio/tools";
import { shape } from "../studio/geometry";
import { analyze } from "../lib/assist";
test("nested copies follow added and deleted children and keep overrides", () => {
  const d = blank(),
    base = make("frame", "first", 0, 0, { main: true }),
    nested = make("group", "first", 0, 0, { parent: base.id }),
    copy = make("frame", "first", 0, 0, { instance: base.id });
  d.nodes.push(base, nested, copy);
  layout(d);
  const before = parse(d),
    child = make("rect", "first", 5, 5, { parent: nested.id });
  d.nodes.push(child);
  layout(d, before);
  const linked = d.nodes.find((v) => v.instance === child.id)!;
  assert.ok(linked);
  linked.overrides = ["fill"];
  linked.fill = "#000000";
  child.w = 40;
  layout(d);
  assert.equal(linked.fill, "#000000");
  assert.equal(linked.w, 40);
  const prev = parse(d);
  d.nodes = d.nodes.filter((n) => n !== child);
  layout(d, prev);
  assert.ok(!d.nodes.includes(linked));
});
test("network branches and physics output round trip", () => {
  const d = blank(),
    v = make("path", "first", 0, 0, {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 2, y: 0 },
      ],
      edges: [
        [0, 1],
        [0, 2],
      ],
    });
  assert.equal(shape(v), "M0 0 L1 1 M0 0 L2 0");
  v.keys = simulate([v], 400, 1000, 0.75, 30, false)[0].keys;
  d.nodes.push(v);
  assert.equal(parse(d).nodes[0].keys?.length, 76);
  assert.ok(v.keys.every((k) => k.y + k.h <= 400));
});
test("assistant learns repeated spacing and flags outlier alignment", () => {
  const items = [0, 1, 2].map((i) =>
    make("rect", "first", i * 60, i === 1 ? 3 : 0)
  );
  const r = analyze(items);
  assert.equal(r.suggestion?.x, 180);
  assert.equal(r.issues[0].fix.y, 0);
});
