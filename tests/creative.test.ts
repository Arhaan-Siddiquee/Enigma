import { test } from "node:test";
import assert from "node:assert/strict";
import { easing, evaluate, filterStack, project } from "../studio/creative";
import { make, blank, parse } from "../studio/model";
test("Creative settings survive document validation and compose without mutation", () => {
  const d = blank(),
    layer = make("rect", "first", 0, 0, {
      effects: [
        { type: "blur", value: 3, on: true },
        { type: "contrast", value: 190, on: false },
      ],
      warp: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      graph: [
        {
          source: "scroll",
          op: "linear",
          rate: 1,
          gain: 80,
          offset: 0,
          out: "y",
          begin: 0.25,
          end: 0.75,
        },
      ],
    });
  d.nodes.push(layer);
  const n = parse(d).nodes[0];
  assert.equal(filterStack(n), "blur(3px)");
  assert.equal(project(n), "matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)");
  assert.equal(
    evaluate(n, {
      scroll: 0.5,
      "pointer X": 0,
      "pointer Y": 0,
      sound: 0,
      time: 0,
      "hand X": 0,
      "hand Y": 0,
      pinch: 0,
    }).y,
    40
  );
  assert.equal(n.y, 0);
  assert.ok(easing(0.5, [0.1, 0.9, 0.3, 1]) > 0.8);
  assert.throws(() =>
    parse({
      ...d,
      nodes: [{ ...n, feed: { url: "http://invalid.example", path: "" } }],
    })
  );
});
