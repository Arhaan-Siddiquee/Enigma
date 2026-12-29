import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  parse,
  make,
  cloneNodes,
  space,
  moveInto,
  snap,
  world,
  uid,
} from "../studio/model";
import { layout, constrain } from "../studio/layout";
import { shape, path } from "../studio/geometry";
import { conflicts, diff, patch, reverse } from "../studio/storage";
import { source } from "../studio/output";
import { spring, at } from "../studio/animation";
const page = "first";
test("nested transforms invert through rotation and mirroring", () => {
  const a = make("frame", page, -33, 17, { angle: 42, flipX: true }),
    b = make("group", page, 8, 20, { parent: a.id, angle: 23 });
  const p = space([a, b], b.id, space([a, b], b.id, { x: -4, y: 23 }), true);
  assert.ok(Math.hypot(p.x + 4, p.y - 23) < 1e-6);
});
test("reject cycles, duplicate IDs, untrusted assets and unknown formats", () => {
  const n = make("rect", page);
  for (const d of [
    { ...blank(), version: 4 },
    { ...blank(), nodes: [n, n] },
    { ...blank(), nodes: [{ ...n, parent: n.id }] },
    { ...blank(), nodes: [{ ...n, src: "https://invalid.example/" }] },
    { ...blank(), nodes: [{ ...n, url: "javascript:alert(1)" }] },
  ])
    assert.throws(() => parse(d));
});
test("pages, masks and prototype targets follow deep copies", () => {
  const a = make("frame", page),
    b = make("rect", page, 0, 0, { parent: a.id, target: a.id });
  a.mask = b.id;
  const [x, y] = cloneNodes([a, b], [a.id], 0, "copy");
  assert.equal(x.mask, y.id);
  assert.equal(y.target, x.id);
  assert.equal(y.parent, x.id);
  assert.equal(y.page, "copy");
});
test("parenting preserves world position and prohibits cycles", () => {
  const a = make("frame", page, -100, 50),
    b = make("rect", page, 20, -40),
    list = [a, b];
  moveInto(list, b, a.id);
  assert.equal(world(list, b).x, 20);
  moveInto(list, a, b.id);
  assert.equal(a.parent, "root");
});
test("snap center and edge in world units", () => {
  assert.deepEqual(snap(8, 20, [19, 40], 3), { line: 19, value: 9 });
  assert.equal(snap(11, 8, [20], 3).value, 12);
});
test("flex row fills after padding, gap and hug measurement", () => {
  const a = make("frame", page, 0, 0, {
    layout: "horizontal",
    w: 300,
    pad: [5, 10, 5, 10],
    gap: 10,
    heightMode: "hug",
  });
  const b = make("rect", page, 0, 0, { parent: a.id, w: 70, h: 30, order: 1 }),
    c = make("rect", page, 0, 0, {
      parent: a.id,
      widthMode: "fill",
      h: 50,
      order: 2,
    });
  layout({ ...blank(), nodes: [a, b, c] });
  assert.equal(c.w, 200);
  assert.equal(c.x, 90);
  assert.equal(a.h, 60);
});
test("stretch and center respond independently", () => {
  const a = make("frame", page),
    b = make("rect", page, 0, 0, { cx: "stretch", cy: "center" });
  constrain(b, a, { ...a, w: a.w + 40, h: a.h + 16 });
  assert.equal(b.w, 200);
  assert.equal(b.y, 8);
});
test("merge detects collisions and undo preserves remote edits", () => {
  const a = make("rect", page),
    b = make("text", page),
    d = { ...blank(), nodes: [a, b] };
  const mine = structuredClone(d),
    other = structuredClone(d);
  mine.nodes[0].x = 40;
  other.nodes[1].x = 60;
  const merged = patch(other, diff(d, mine)),
    restored = patch(merged, reverse(diff(d, mine)));
  assert.deepEqual(restored, other);
  other.nodes[0].x = 95;
  assert.equal(conflicts(d, mine, other)[0].conflict, true);
  assert.equal(patch(other, reverse(diff(d, mine))).nodes[0].x, 95);
});
test("component overrides persist and variable aliases resolve", () => {
  const main = make("rect", page, 0, 0, { main: true, w: 444 }),
    i = make("rect", page, 0, 0, {
      instance: main.id,
      fill: "#ffeeee",
      overrides: ["fill"],
    });
  const doc = blank(),
    id = uid();
  doc.tokens = [
    { id, name: "Accent", field: "fill", light: "#ffffff", dark: "#000000" },
    { id: uid(), alias: id, name: "Use", field: "fill", light: "", dark: "" },
  ];
  main.token = doc.tokens[1].id;
  doc.nodes = [main, i];
  layout(doc);
  assert.equal(main.fill, "#ffffff");
  assert.equal(i.fill, "#ffeeee");
  assert.equal(i.w, 444);
  doc.tokens[0].alias = doc.tokens[1].id;
  assert.throws(() => parse(doc));
});
test("paths close and retain cubic handles", () => {
  assert.equal(
    path(
      [
        { x: 1, y: 2, cx: 3, cy: 4 },
        { x: 5, y: 6 },
      ],
      true
    ),
    "M1 2 C3 4 5 6 5 6 L1 2Z"
  );
  assert.ok(shape(make("ring", page)).split("M").length === 3);
});
test("code escapes text and respects hierarchy", () => {
  const a = make("frame", page),
    b = make("text", page, 0, 0, { parent: a.id, text: "<script>" }),
    d = { ...blank(), nodes: [a, b] };
  assert.match(source(d, a.id, "HTML"), /&lt;script&gt;/);
  assert.match(source(d, a.id, "TSX"), /export default/);
});
test("timeline interpolation and damped motion", () => {
  const n = make("rect", page);
  n.keys = [
    { ...n, time: 0 },
    { ...n, x: 60, time: 1000 },
  ];
  assert.equal(at(n, 500).x, 30);
  assert.equal(spring(0), 0);
  assert.ok(Math.abs(spring(3) - 1) < 0.001);
});
